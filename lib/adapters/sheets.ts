import { outbound } from "../outbound";

export type SheetRowInput = string[];

export async function appendSheetRows(
  rows: SheetRowInput[],
  env: { GOOGLE_ACCESS_TOKEN?: string; GOOGLE_SHEET_ID?: string; GOOGLE_SHEET_RANGE?: string; [key: string]: string | undefined },
  fetchImpl: typeof fetch = fetch,
): Promise<{ origin: "mock" | "sheets"; error?: string }> {
  if (!env.GOOGLE_ACCESS_TOKEN || !env.GOOGLE_SHEET_ID) return { origin: "mock" };
  const range = encodeURIComponent(env.GOOGLE_SHEET_RANGE?.trim() || "Sheet1!A:G");
  const response = await outbound(fetchImpl,
    `https://sheets.googleapis.com/v4/spreadsheets/${env.GOOGLE_SHEET_ID}/values/${range}:append?valueInputOption=USER_ENTERED`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.GOOGLE_ACCESS_TOKEN}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ values: rows }),
    },
  );
  if (!response.ok) return { origin: "sheets", error: `Sheets returned ${response.status}` };
  return { origin: "sheets" };
}
