import { extractWithRules, type ExtractInput } from "../extract";
import { extractionFromModel, ModelExtractionSchema } from "../schemas";
import type { Extraction, ProviderName } from "../types";

export type AiEnv = {
  AI_PROVIDER?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  [key: string]: string | undefined;
};

export type ExtractResult = {
  extraction: Extraction;
  provider: ProviderName;
  note: string | null;
};

function rules(input: ExtractInput, note: string | null): ExtractResult {
  return { extraction: extractWithRules(input), provider: "rules", note };
}

export function resolveProvider(env: AiEnv): ProviderName {
  const forced = env.AI_PROVIDER?.trim().toLowerCase();
  if (forced === "rules") return "rules";
  if (forced === "gemini" && env.GEMINI_API_KEY) return "gemini";
  if (forced === "groq" && env.GROQ_API_KEY) return "groq";
  if (forced === "openai" && env.OPENAI_API_KEY) return "openai";
  if (forced === "gemini" || forced === "groq" || forced === "openai") return "rules";
  if (env.GEMINI_API_KEY) return "gemini";
  if (env.GROQ_API_KEY) return "groq";
  if (env.OPENAI_API_KEY) return "openai";
  return "rules";
}

function promptFor(input: ExtractInput): string {
  const people = input.attendees.map((person) => `${person.name} <${person.email}>`).join("\n");
  return `You extract project decisions from a meeting transcript.
Meeting day: ${input.heldOn}
Project: ${input.projectName}
People:
${people || "None listed"}

Return JSON only, with this shape:
{
  "summary": "one or two sentences",
  "decisions": [{ "text": "", "owner": "" }],
  "actionItems": [{ "title": "", "detail": "", "owner": "", "duePhrase": "", "priority": "low|medium|high", "sourceQuote": "" }],
  "openQuestions": [{ "text": "", "raisedBy": "" }]
}

Rules:
- Use only commitments that were actually said.
- owner and raisedBy must be a person from the list, or null.
- duePhrase must be the timing words from the transcript, such as "Friday", "tomorrow", "next Tuesday", "end of month", or null. Do not invent an ISO date.
- priority is high only for urgent, today, or end of day.
- sourceQuote is the sentence you used.
- No markdown fences.

Transcript:
${input.transcript}`;
}

function stripFence(text: string): string {
  return text.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "");
}

async function complete(provider: ProviderName, prompt: string, env: AiEnv, fetchImpl: typeof fetch): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    if (provider === "gemini") {
      const model = env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const response = await fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
          }),
        },
      );
      if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
      const body = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
      if (!text) throw new Error("Gemini returned an empty response");
      return text;
    }

    const isGroq = provider === "groq";
    const response = await fetchImpl(isGroq ? "https://api.groq.com/openai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${isGroq ? env.GROQ_API_KEY : env.OPENAI_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: isGroq ? env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile" : env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You return only valid JSON for meeting extraction." },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!response.ok) throw new Error(`${isGroq ? "Groq" : "ChatGPT"} returned ${response.status}`);
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = body.choices?.[0]?.message?.content ?? "";
    if (!text) throw new Error(`${isGroq ? "Groq" : "ChatGPT"} returned an empty response`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function extractMeetingContent(
  input: ExtractInput,
  deps?: { fetch?: typeof fetch; env?: AiEnv },
): Promise<ExtractResult> {
  const env = deps?.env ?? process.env;
  const fetchImpl = deps?.fetch ?? fetch;
  const provider = resolveProvider(env);
  if (provider === "rules") {
    const forced = env.AI_PROVIDER?.trim().toLowerCase();
    const labels: Record<string, string> = { gemini: "Gemini", groq: "Groq", openai: "ChatGPT" };
    const missing = forced ? labels[forced] : undefined;
    return rules(input, missing ? `${missing} was selected but no key is set. The studio reader filled this in.` : null);
  }

  try {
    const raw = await complete(provider, promptFor(input), env, fetchImpl);
    const parsed = ModelExtractionSchema.safeParse(JSON.parse(stripFence(raw)));
    if (!parsed.success) {
      return rules(input, "The model response did not match the expected shape. The studio reader filled this in.");
    }
    return {
      extraction: extractionFromModel(parsed.data, input.attendees, input.heldOn, input.idPrefix),
      provider,
      note: null,
    };
  } catch {
    return rules(input, "The model did not respond. The studio reader filled this in.");
  }
}
