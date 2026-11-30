# Known limits

These are limits of this build, not a record of outages.

- Without `DATABASE_URL`, the studio still lives in process memory. A cold start on Vercel drops anything that was not in the sample. With `DATABASE_URL` set, meetings, tasks, drafts, and the audit log are in Postgres and survive a cold start. Run `npm run db:migrate` once or the health check reports the tables as missing.
- There is one shared admin password, not a separate account per person. Viewers can read the sample. Writes need that password, or `API_KEY` for scripts. A short password or a short API key is ignored.
- The studio reader only notices explicit commitments: "Decision:", "I will", "Name, can you", "Open question:", and sentences that end with a question mark. Implied tasks, jokes, and sarcasm are missed. Review is the point of the screen.
- A weekday named inside the work itself, such as "send the Friday newsletter", can be read as a deadline when no other timing is present.
- "Next Tuesday" means Tuesday of the following week, with Monday as the first day. "End of week" means the coming Friday, including today when today is Friday.
- Dates are calendar days. Time of day and time zones are not modeled. "End of day" is the meeting day.
- The reader is English only.
- Uploads accept txt, vtt, and srt. There is no speech to text. Speaker names have to already be in the file.
- Fireflies deliveries without `FIREFLIES_WEBHOOK_SECRET` are refused unless an admin session or API key is present. Set the secret before pointing Fireflies at the public webhook.
- Approving a follow up files a Gmail draft when `GMAIL_ACCESS_TOKEN` is set. The app never calls the Gmail send endpoint. Without a token, the draft stays in this outbox.
- Column moves on the board stay in this app. They are not written back to Trello lists.
- Notion expects the database title property to be named `Name`, unless `NOTION_TITLE_PROPERTY` says otherwise.
- Google Sheets and Notion need a token you already have. This app does not run an OAuth consent screen.
- Slack, Notion, and Sheets calls happen only after a confirm click, and a failed call is reported as the HTTP status. Tokens are not logged, but a bad token just fails.
- Model output that is not the expected JSON falls back to the studio reader. The note on the meeting says so.
- The MCP endpoint is stateless. When `API_KEY` is set, every call needs that key. Otherwise write tools need an admin session. `create_tasks` and `approve_followup` still refuse unless `confirm` is true.
- The n8n workflow stops at extraction. It does not create tasks and does not send mail. When `API_KEY` is set, n8n must send that key.
- Rate limits live in each server process. They are not shared across many instances.
- The audit log in demo memory keeps the latest 500 events and disappears on a cold start. Postgres keeps the audit rows across a sample restore.
- Content Security Policy allows inline scripts and styles because the Next.js runtime needs them.
- Sentry, when `SENTRY_DSN` is set, receives the error message and a short stack. Request bodies and secrets are not sent.
