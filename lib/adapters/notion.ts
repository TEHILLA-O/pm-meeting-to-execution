import { outbound } from "../outbound";

function chunks(text: string): string[] {
  const parts: string[] = [];
  let rest = text;
  while (rest.length > 0) {
    parts.push(rest.slice(0, 1800));
    rest = rest.slice(1800);
  }
  return parts.length > 0 ? parts : [""];
}

export async function saveNotionNote(
  input: { title: string; body: string },
  env: { NOTION_TOKEN?: string; NOTION_DATABASE_ID?: string; NOTION_TITLE_PROPERTY?: string; [key: string]: string | undefined },
  fetchImpl: typeof fetch = fetch,
): Promise<{ origin: "mock" | "notion"; externalId: string | null; error?: string }> {
  if (!env.NOTION_TOKEN || !env.NOTION_DATABASE_ID) return { origin: "mock", externalId: null };
  const titleKey = env.NOTION_TITLE_PROPERTY?.trim() || "Name";
  const response = await outbound(fetchImpl, "https://api.notion.com/v1/pages", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.NOTION_TOKEN}`,
      "content-type": "application/json",
      "notion-version": "2022-06-28",
    },
    body: JSON.stringify({
      parent: { database_id: env.NOTION_DATABASE_ID },
      properties: {
        [titleKey]: { title: [{ type: "text", text: { content: input.title.slice(0, 200) } }] },
      },
      children: chunks(input.body).map((content) => ({
        object: "block",
        type: "paragraph",
        paragraph: { rich_text: [{ type: "text", text: { content } }] },
      })),
    }),
  });
  if (!response.ok) return { origin: "notion", externalId: null, error: `Notion returned ${response.status}` };
  const body = (await response.json()) as { id?: string };
  return { origin: "notion", externalId: body.id ?? null };
}
