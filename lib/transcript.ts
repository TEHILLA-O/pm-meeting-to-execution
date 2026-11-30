export function normalizeTranscript(raw: string): string {
  return raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\u00a0/g, " ")
    .trim();
}

export function parseTranscriptFile(filename: string, raw: string): string {
  const name = filename.toLowerCase();
  const text = normalizeTranscript(raw);
  if (name.endsWith(".vtt") || text.startsWith("WEBVTT")) return captionsToTranscript(text, true);
  if (name.endsWith(".srt")) return captionsToTranscript(text, false);
  return text;
}

function captionsToTranscript(text: string, vtt: boolean): string {
  const lines = text.split("\n");
  const cues: string[] = [];
  let buffer: string[] = [];

  const flush = () => {
    const cue = buffer.join(" ").replace(/\s+/g, " ").trim();
    buffer = [];
    if (!cue) return;
    if (cues[cues.length - 1] === cue) return;
    cues.push(cue);
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }
    if (vtt && (trimmed === "WEBVTT" || trimmed.startsWith("NOTE") || trimmed.startsWith("STYLE") || trimmed.startsWith("REGION"))) {
      continue;
    }
    if (/^\d+$/.test(trimmed)) continue;
    if (trimmed.includes("-->")) continue;
    if (/^(kind|language):/i.test(trimmed)) continue;
    buffer.push(trimmed.replace(/<[^>]+>/g, ""));
  }
  flush();
  return cues.join("\n");
}

export type Turn = { speaker: string | null; text: string };

const SPEAKER_LINE = /^([A-Z][A-Za-z.'’-]{0,30}(?: [A-Z][A-Za-z.'’-]{0,30}){0,3}):\s+(.+)$/;

export function splitTurns(transcript: string): Turn[] {
  const turns: Turn[] = [];
  for (const line of normalizeTranscript(transcript).split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = SPEAKER_LINE.exec(trimmed);
    if (match) {
      turns.push({ speaker: match[1].trim(), text: match[2].trim() });
    } else if (turns.length > 0 && turns[turns.length - 1].speaker) {
      turns[turns.length - 1].text = `${turns[turns.length - 1].text} ${trimmed}`;
    } else {
      turns.push({ speaker: null, text: trimmed });
    }
  }
  return turns;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 1);
}
