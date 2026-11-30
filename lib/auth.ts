import { createHmac, timingSafeEqual } from "crypto";
import type { Actor } from "./actor";

export const SESSION_COOKIE = "marlow_session";
const WEEK = 7 * 24 * 60 * 60 * 1000;

type Env = { [key: string]: string | undefined };

export function passwordValue(env: Env = process.env): string {
  return env.ADMIN_PASSWORD ?? "";
}

export function apiKeyValue(env: Env = process.env): string {
  return env.API_KEY ?? "";
}

export function authConfigured(env: Env = process.env): boolean {
  return passwordValue(env).length >= 8;
}

export function apiKeyConfigured(env: Env = process.env): boolean {
  return apiKeyValue(env).length >= 16;
}

export function authState(env: Env = process.env): "off" | "weak" | "password" {
  const password = passwordValue(env);
  if (!password) return "off";
  return password.length >= 8 ? "password" : "weak";
}

export function apiKeyState(env: Env = process.env): "off" | "weak" | "on" {
  const key = apiKeyValue(env);
  if (!key) return "off";
  return key.length >= 16 ? "on" : "weak";
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) {
    const filler = Buffer.alloc(32);
    timingSafeEqual(filler, Buffer.alloc(32));
    return false;
  }
  return timingSafeEqual(a, b);
}

export function passwordMatches(input: string, env: Env = process.env): boolean {
  if (!authConfigured(env)) return false;
  return safeEqual(input, passwordValue(env));
}

export function apiKeyMatches(presented: string | null | undefined, env: Env = process.env): boolean {
  if (!apiKeyConfigured(env) || !presented) return false;
  return safeEqual(presented, apiKeyValue(env));
}

export function signSession(env: Env = process.env, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp: now + WEEK })).toString("base64url");
  const signature = createHmac("sha256", passwordValue(env)).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function readSession(token: string | undefined, env: Env = process.env, now = Date.now()): { role: "admin" | "viewer" } {
  if (!token || !authConfigured(env)) return { role: "viewer" };
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return { role: "viewer" };
  const expected = createHmac("sha256", passwordValue(env)).update(payload).digest("base64url");
  if (!safeEqual(signature, expected)) return { role: "viewer" };
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { role?: string; exp?: number };
    if (data.role !== "admin" || typeof data.exp !== "number" || data.exp < now) return { role: "viewer" };
    return { role: "admin" };
  } catch {
    return { role: "viewer" };
  }
}

export function cookieFrom(request: Request, name = SESSION_COOKIE): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) return decodeURIComponent(trimmed.slice(name.length + 1));
  }
  return undefined;
}

export function presentedApiKey(request: Request): string | null {
  const header = request.headers.get("x-api-key");
  if (header) return header.trim();
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  return match?.[1] ?? null;
}

export function identify(request: Request, env: Env = process.env): Actor {
  if (apiKeyMatches(presentedApiKey(request), env)) return { actor: "api", role: "admin", writer: true };
  if (readSession(cookieFrom(request), env).role === "admin") return { actor: "admin", role: "admin", writer: true };
  return { actor: "visitor", role: "viewer", writer: false };
}

export function cookieSecure(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  const host = request.headers.get("host") ?? "";
  return process.env.NODE_ENV === "production" && !host.startsWith("localhost") && !host.startsWith("127.0.0.1");
}

export function sessionCookie(token: string, request: Request): string {
  const secure = cookieSecure(request) ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800${secure}`;
}

export function clearSessionCookie(request: Request): string {
  const secure = cookieSecure(request) ? "; Secure" : "";
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}
