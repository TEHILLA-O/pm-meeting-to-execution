import { resolveProvider, type AiEnv } from "../ai/provider";

export type IntegrationMap = {
  reader: "gemini" | "groq" | "openai" | "rules";
  fireflies: "live" | "mock";
  trello: "live" | "mock";
  gmail: "live" | "mock";
  slack: "live" | "mock";
  notion: "live" | "mock";
  sheets: "live" | "mock";
};

export function integrationStatus(env: AiEnv & {
  FIREFLIES_WEBHOOK_SECRET?: string;
  TRELLO_API_KEY?: string;
  TRELLO_TOKEN?: string;
  TRELLO_LIST_ID?: string;
  GMAIL_ACCESS_TOKEN?: string;
  SLACK_BOT_TOKEN?: string;
  SLACK_CHANNEL_ID?: string;
  NOTION_TOKEN?: string;
  NOTION_DATABASE_ID?: string;
  GOOGLE_ACCESS_TOKEN?: string;
  GOOGLE_SHEET_ID?: string;
  [key: string]: string | undefined;
} = process.env): IntegrationMap {
  return {
    reader: resolveProvider(env),
    fireflies: env.FIREFLIES_WEBHOOK_SECRET ? "live" : "mock",
    trello: env.TRELLO_API_KEY && env.TRELLO_TOKEN && env.TRELLO_LIST_ID ? "live" : "mock",
    gmail: env.GMAIL_ACCESS_TOKEN ? "live" : "mock",
    slack: env.SLACK_BOT_TOKEN && env.SLACK_CHANNEL_ID ? "live" : "mock",
    notion: env.NOTION_TOKEN && env.NOTION_DATABASE_ID ? "live" : "mock",
    sheets: env.GOOGLE_ACCESS_TOKEN && env.GOOGLE_SHEET_ID ? "live" : "mock",
  };
}
