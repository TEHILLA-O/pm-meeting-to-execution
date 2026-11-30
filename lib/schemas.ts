import { z } from "zod";
import { isIsoDate, parseDuePhrase } from "./dates";
import { seqId } from "./ids";
import { matchOwner } from "./owners";
import type { Attendee, Extraction, Priority } from "./types";

export const ModelExtractionSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  decisions: z
    .array(
      z.object({
        text: z.string().trim().min(1).max(600),
        owner: z.string().trim().max(120).nullable().optional(),
      }),
    )
    .max(20),
  actionItems: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        detail: z.string().trim().max(800).optional().default(""),
        owner: z.string().trim().max(120).nullable().optional(),
        duePhrase: z.string().trim().max(80).nullable().optional(),
        dueOn: z.string().trim().max(40).nullable().optional(),
        priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
        sourceQuote: z.string().trim().max(800).optional().default(""),
      }),
    )
    .max(30),
  openQuestions: z
    .array(
      z.object({
        text: z.string().trim().min(1).max(600),
        raisedBy: z.string().trim().max(120).nullable().optional(),
      }),
    )
    .max(20),
});

export type ModelExtraction = z.infer<typeof ModelExtractionSchema>;

function asPriority(value: string | undefined): Priority {
  if (value === "low" || value === "high") return value;
  return "medium";
}

function resolveModelDue(duePhrase: string | null | undefined, dueOn: string | null | undefined, heldOn: string): { dueOn: string | null; duePhrase: string | null } {
  const phrase = duePhrase?.trim() || null;
  if (phrase) {
    const parsed = parseDuePhrase(phrase, heldOn);
    if (parsed) return { dueOn: parsed, duePhrase: phrase };
    if (isIsoDate(phrase)) return { dueOn: phrase, duePhrase: phrase };
  }
  if (dueOn && isIsoDate(dueOn)) return { dueOn, duePhrase: phrase };
  return { dueOn: null, duePhrase: phrase };
}

export function extractionFromModel(model: ModelExtraction, attendees: Attendee[], heldOn: string, idPrefix: string): Extraction {
  return {
    summary: model.summary,
    decisions: model.decisions.map((item, index) => ({
      id: seqId(`${idPrefix}_d`, index),
      text: item.text,
      ownerName: matchOwner(item.owner, attendees)?.name ?? item.owner ?? null,
    })),
    actionItems: model.actionItems.map((item, index) => {
      const due = resolveModelDue(item.duePhrase, item.dueOn, heldOn);
      return {
        id: seqId(`${idPrefix}_a`, index),
        title: item.title,
        detail: item.detail || item.sourceQuote || item.title,
        ownerName: matchOwner(item.owner, attendees)?.name ?? item.owner ?? null,
        dueOn: due.dueOn,
        duePhrase: due.duePhrase,
        priority: asPriority(item.priority),
        sourceQuote: item.sourceQuote || item.detail || item.title,
        confidence: 0.74,
        dismissed: false,
      };
    }),
    openQuestions: model.openQuestions.map((item, index) => ({
      id: seqId(`${idPrefix}_q`, index),
      text: item.text,
      raisedBy: matchOwner(item.raisedBy, attendees)?.name ?? item.raisedBy ?? null,
    })),
  };
}

export const ActionPatchSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  detail: z.string().max(800).optional().default(""),
  ownerName: z.string().trim().max(120).nullable(),
  dueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        duePhrase: z.string().max(80).nullable().optional().default(null),
  priority: z.enum(["low", "medium", "high"]),
  sourceQuote: z.string().max(800).optional().default(""),
  confidence: z.number().min(0).max(1).optional().default(0.74),
  dismissed: z.boolean(),
});

export const LoginSchema = z.object({
  password: z.string().min(1).max(200),
});

export const PushTasksSchema = z.object({
  confirm: z.literal(true),
  actionItemIds: z.array(z.string().trim().min(1).max(80)).min(1).max(40),
});

export const MoveTaskSchema = z.object({
  column: z.enum(["todo", "doing", "review", "done"]),
});

export const ShareSchema = z.object({
  confirm: z.literal(true),
  target: z.enum(["slack", "notion", "sheets"]),
});

export const ApproveSchema = z.object({
  confirm: z.literal(true),
  subject: z.string().trim().max(180).optional(),
  body: z.string().trim().max(8000).optional(),
});

export const ConfirmSchema = z.object({
  confirm: z.literal(true),
});

export const RpcSchema = z.object({
  jsonrpc: z.string().max(20).optional(),
  id: z.union([z.string().max(80), z.number(), z.null()]).optional(),
  method: z.string().trim().min(1).max(80),
  params: z
    .object({
      name: z.string().trim().max(80).optional(),
      arguments: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
});

export const ExtractionPatchSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  decisions: z.array(z.object({
    id: z.string().min(1),
    text: z.string().trim().min(1).max(600),
    ownerName: z.string().trim().max(120).nullable(),
  })).max(20),
  actionItems: z.array(ActionPatchSchema).max(40),
  openQuestions: z.array(z.object({
    id: z.string().min(1),
    text: z.string().trim().min(1).max(600),
    raisedBy: z.string().trim().max(120).nullable(),
  })).max(20),
});
