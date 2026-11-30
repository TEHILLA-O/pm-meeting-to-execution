import { findDuePhrase, resolveDue } from "./dates";
import { seqId } from "./ids";
import { matchOwner } from "./owners";
import { normalizeTranscript, splitSentences, splitTurns } from "./transcript";
import type { ActionItem, Attendee, Decision, Extraction, OpenQuestion, Priority } from "./types";

export type ExtractInput = {
  transcript: string;
  attendees: Attendee[];
  heldOn: string;
  projectName: string;
  idPrefix: string;
};

const DECISION_RE =
  /^\s*decision\b|\b(we agreed|we agree|we decided|the decision is|let's go with|let us go with|agreed to|the call is)\b/i;
const OPEN_RE = /^\s*open question\b/i;
const SELF_RE = /\b(I will|I'll|I can take|I can own|I can send|I can share)\b/;
const ASK_RE = /^([A-Z][\p{L}'’.-]+(?:\s[A-Z][\p{L}'’.-]+){0,2}),\s+(?:please\s+)?can you\s+(.+)$/u;
const NAMED_WILL_RE = /^([A-Z][\p{L}'’.-]+(?:\s[A-Z][\p{L}'’.-]+){0,2})\s+will\s+(.+)$/u;

function canonicalOwner(raw: string | null, attendees: Attendee[]): string | null {
  if (!raw) return null;
  const matched = matchOwner(raw, attendees);
  if (matched) return matched.name;
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return null;
  return cleaned;
}

function stripDue(text: string): string {
  const duePhrase = findDuePhrase(text);
  if (!duePhrase) return text;
  const escaped = duePhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text
    .replace(new RegExp(`\\b(?:by|on|before|due)?\\s*${escaped}\\b`, "i"), " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanTitle(body: string, ownerRaw: string | null): string {
  let text = body.trim().replace(/^(yes[,.]?\s+)/i, "");
  if (ownerRaw) {
    const escaped = ownerRaw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(`^${escaped},?\\s+will\\s+`, "i"), "");
    text = text.replace(new RegExp(`^${escaped},?\\s+`, "i"), "");
  }
  text = text.replace(/^(i will|i'll|i can take|i can own|i can send|i can share|please|can you|action)\b[:\s]*/i, "");
  text = stripDue(text);
  text = text.replace(/[.?!]+$/g, "").replace(/\s+/g, " ").trim();
  if (!text) return body.replace(/[.?!]+$/g, "").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function cleanStatement(sentence: string, prefix: RegExp): string {
  const text = sentence.replace(prefix, "").replace(/[.?!]+$/g, "").trim();
  if (!text) return sentence.replace(/[.?!]+$/g, "").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function priorityFor(sentence: string): Priority {
  if (/\b(urgent|asap|eod|end of day|no later than today|today)\b/i.test(sentence)) return "high";
  if (/\b(when you can|no rush|low priority|if you have time)\b/i.test(sentence)) return "low";
  return "medium";
}

function summaryFor(projectName: string, extraction: Pick<Extraction, "decisions" | "actionItems" | "openQuestions">): string {
  const decisions = extraction.decisions.length;
  const actions = extraction.actionItems.length;
  const questions = extraction.openQuestions.length;
  if (decisions + actions + questions === 0) {
    return `Nothing firm was captured from ${projectName}. Add decisions and actions on the review screen.`;
  }
  const decisionLabel = decisions === 1 ? "1 decision" : `${decisions} decisions`;
  const actionLabel = actions === 1 ? "1 action" : `${actions} actions`;
  const questionLabel = questions === 1 ? "1 open question" : `${questions} open questions`;
  return `From ${projectName}: ${decisionLabel}, ${actionLabel}, and ${questionLabel}.`;
}

type ActionHit = { ownerRaw: string | null; body: string; confidence: number };

function matchAction(sentence: string, speaker: string | null): ActionHit | null {
  const ask = ASK_RE.exec(sentence);
  if (ask) return { ownerRaw: ask[1], body: ask[2], confidence: 0.84 };
  if (SELF_RE.test(sentence)) return { ownerRaw: speaker, body: sentence, confidence: 0.9 };
  const named = NAMED_WILL_RE.exec(sentence);
  if (named) return { ownerRaw: named[1], body: sentence, confidence: 0.8 };
  if (/^\s*(please|action)\b/i.test(sentence)) return { ownerRaw: speaker, body: sentence, confidence: 0.7 };
  return null;
}

export function extractWithRules(input: ExtractInput): Extraction {
  const transcript = normalizeTranscript(input.transcript);
  const decisions: Decision[] = [];
  const actionItems: ActionItem[] = [];
  const openQuestions: OpenQuestion[] = [];
  const seen = new Set<string>();

  for (const turn of splitTurns(transcript)) {
    const speaker = canonicalOwner(turn.speaker, input.attendees);
    for (const sentence of splitSentences(turn.text)) {
      if (DECISION_RE.test(sentence)) {
        decisions.push({
          id: seqId(`${input.idPrefix}_d`, decisions.length),
          text: cleanStatement(sentence, /^\s*decision\b\s*[:\-]?\s*/i),
          ownerName: speaker,
        });
        continue;
      }
      if (OPEN_RE.test(sentence)) {
        openQuestions.push({
          id: seqId(`${input.idPrefix}_q`, openQuestions.length),
          text: cleanStatement(sentence, /^\s*open question\b\s*[:\-]?\s*/i),
          raisedBy: speaker,
        });
        continue;
      }
      const action = matchAction(sentence, speaker);
      if (action) {
        const ownerName = canonicalOwner(action.ownerRaw, input.attendees);
        const title = cleanTitle(action.body, action.ownerRaw);
        const key = `${(ownerName ?? "").toLowerCase()}|${title.toLowerCase()}`;
        if (seen.has(key) || title.length < 3) continue;
        seen.add(key);
        const due = resolveDue(sentence, input.heldOn);
        actionItems.push({
          id: seqId(`${input.idPrefix}_a`, actionItems.length),
          title,
          detail: sentence.replace(/[.?!]+$/g, "").trim(),
          ownerName,
          dueOn: due.dueOn,
          duePhrase: due.duePhrase,
          priority: priorityFor(sentence),
          sourceQuote: sentence.trim(),
          confidence: action.confidence,
          dismissed: false,
        });
        continue;
      }
      if (sentence.trim().endsWith("?")) {
        openQuestions.push({
          id: seqId(`${input.idPrefix}_q`, openQuestions.length),
          text: cleanStatement(sentence, /^\s*/),
          raisedBy: speaker,
        });
      }
    }
  }

  const extraction: Extraction = { summary: "", decisions, actionItems, openQuestions };
  extraction.summary = summaryFor(input.projectName, extraction);
  return extraction;
}
