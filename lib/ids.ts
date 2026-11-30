import { z } from "zod";
import { HttpError } from "./http";

const IdSchema = z.string().trim().min(1).max(80).regex(/^[A-Za-z0-9_]+$/);

export function nid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function parseId(id: string): string {
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success) throw new HttpError(400, "That address is not valid.");
  return parsed.data;
}

export function seqId(prefix: string, index: number): string {
  return `${prefix}_${index + 1}`;
}
