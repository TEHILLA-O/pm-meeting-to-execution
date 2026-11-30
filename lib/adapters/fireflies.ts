import { createHmac, timingSafeEqual } from "crypto";
import { isIsoDate } from "../dates";
import type { Attendee } from "../types";

export function verifyFirefliesSignature(rawBody: string, signature: string | null, secret: string | undefined): { ok: boolean; demo: boolean } {
  if (!secret) return { ok: true, demo: true };
  if (!signature) return { ok: false, demo: false };
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signature.replace(/^sha256=/i, "").trim().toLowerCase();
  const left = Buffer.from(digest);
  const right = Buffer.from(provided);
  if (left.length !== right.length) return { ok: false, demo: false };
  return { ok: timingSafeEqual(left, right), demo: false };
}

export type FirefliesMeeting = {
  title: string;
  heldOn: string | null;
  transcript: string;
  attendees: Attendee[];
  projectId: string | null;
  externalId: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match && isIsoDate(match[1]) ? match[1] : null;
}

function attendeeFrom(value: unknown): Attendee | null {
  if (typeof value === "string") {
    const email = value.trim();
    if (!email.includes("@")) return { name: email, email: "" };
    const name = email.split("@")[0].replace(/[._]/g, " ");
    return { name: name.replace(/\b\w/g, (letter) => letter.toUpperCase()), email };
  }
  const record = asRecord(value);
  if (!record) return null;
  const email = typeof record.email === "string" ? record.email : "";
  const name = typeof record.name === "string" ? record.name : typeof record.displayName === "string" ? record.displayName : "";
  if (!name && !email) return null;
  return { name: name || email, email };
}

export function parseFirefliesPayload(body: unknown, fallbackDay: string): FirefliesMeeting | { error: string } {
  const root = asRecord(body);
  if (!root) return { error: "The webhook body needs to be a JSON object." };

  const nested = asRecord(root.meeting) ?? asRecord(root.transcript) ?? root;
  const title =
    (typeof nested.title === "string" && nested.title.trim()) ||
    (typeof root.title === "string" && root.title.trim()) ||
    "Fireflies meeting";

  const sentences = Array.isArray(nested.sentences) ? nested.sentences : Array.isArray(root.sentences) ? root.sentences : null;
  let transcript = "";
  if (sentences) {
    transcript = sentences
      .map((sentence) => {
        const record = asRecord(sentence);
        if (!record) return "";
        const speaker = typeof record.speaker_name === "string" ? record.speaker_name : typeof record.speaker === "string" ? record.speaker : "";
        const text = typeof record.raw_text === "string" ? record.raw_text : typeof record.text === "string" ? record.text : "";
        if (!text.trim()) return "";
        return speaker ? `${speaker}: ${text.trim()}` : text.trim();
      })
      .filter(Boolean)
      .join("\n");
  } else if (typeof nested.transcript === "string") {
    transcript = nested.transcript;
  } else if (typeof root.transcript === "string") {
    transcript = root.transcript;
  }

  transcript = transcript.trim();
  if (transcript.length < 10) return { error: "The webhook did not include a transcript." };

  const peopleRaw = nested.participants ?? nested.attendees ?? root.attendees ?? root.participants;
  const attendees = Array.isArray(peopleRaw) ? peopleRaw.map(attendeeFrom).filter((person): person is Attendee => Boolean(person && person.name)) : [];

  const projectId =
    (typeof root.projectId === "string" && root.projectId) ||
    (typeof nested.projectId === "string" && nested.projectId) ||
    null;

  return {
    title: title.slice(0, 140),
    heldOn: dateOnly(nested.date) ?? dateOnly(root.date) ?? dateOnly(nested.dateString) ?? fallbackDay,
    transcript: transcript.slice(0, 80000),
    attendees,
    projectId,
    externalId: typeof root.meetingId === "string" ? root.meetingId : typeof nested.id === "string" ? nested.id : null,
  };
}
