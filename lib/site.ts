export function siteUrl(): URL {
  const raw = process.env.APP_BASE_URL?.trim() || "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}
