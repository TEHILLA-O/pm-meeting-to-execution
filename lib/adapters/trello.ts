export type TrelloEnv = {
  TRELLO_API_KEY?: string;
  TRELLO_TOKEN?: string;
  TRELLO_LIST_ID?: string;
  [key: string]: string | undefined;
};

import { outbound } from "../outbound";

export type TrelloCardInput = {
  localId: string;
  name: string;
  desc: string;
  due: string | null;
};

export type TrelloCardResult = {
  localId: string;
  origin: "mock" | "trello";
  externalId: string | null;
  externalUrl: string | null;
  error?: string;
};

function redact(message: string): string {
  return message.replace(/(token|key)=[^&\s]+/gi, "$1=redacted");
}

export function trelloReady(env: TrelloEnv): boolean {
  return Boolean(env.TRELLO_API_KEY && env.TRELLO_TOKEN && env.TRELLO_LIST_ID);
}

export async function createTrelloCards(
  cards: TrelloCardInput[],
  env: TrelloEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<TrelloCardResult[]> {
  if (!trelloReady(env)) {
    return cards.map((card) => ({
      localId: card.localId,
      origin: "mock",
      externalId: `mock_${card.localId}`,
      externalUrl: null,
    }));
  }

  const results: TrelloCardResult[] = [];
  for (const card of cards) {
    const url = new URL("https://api.trello.com/1/cards");
    url.searchParams.set("key", env.TRELLO_API_KEY ?? "");
    url.searchParams.set("token", env.TRELLO_TOKEN ?? "");
    url.searchParams.set("idList", env.TRELLO_LIST_ID ?? "");
    url.searchParams.set("name", card.name);
    url.searchParams.set("desc", card.desc);
    if (card.due) url.searchParams.set("due", `${card.due}T17:00:00.000Z`);
    try {
      const response = await outbound(fetchImpl, url, { method: "POST" });
      if (!response.ok) throw new Error(`Trello returned ${response.status}`);
      const body = (await response.json()) as { id?: string; shortUrl?: string; url?: string };
      results.push({
        localId: card.localId,
        origin: "trello",
        externalId: body.id ?? null,
        externalUrl: body.shortUrl ?? body.url ?? null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Trello request failed";
      results.push({
        localId: card.localId,
        origin: "trello",
        externalId: null,
        externalUrl: null,
        error: redact(message),
      });
    }
  }
  return results;
}
