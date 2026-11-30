# Known limits

These are limits of this build, not a record of outages.

- The studio data lives in process memory, with a best effort write to `data/store.json` when the disk is writable. On Vercel the disk is read only, so a new meeting disappears when the instance goes cold.
- There is no login. Anyone who can reach the deployment can read the sample and call the API.
- The studio reader only notices explicit commitments: "Decision:", "I will", "Name, can you", "Open question:", and sentences that end with a question mark. Implied tasks, jokes, and sarcasm are missed. Review is the point of the screen.
- A weekday named inside the work itself, such as "send the Friday newsletter", can be read as a deadline when no other timing is present.
- "Next Tuesday" means Tuesday of the following week, with Monday as the first day. "End of week" means the coming Friday, including today when today is Friday.
- Dates are calendar days. Time of day and time zones are not modeled. "End of day" is the meeting day.
- The reader is English only.
- Uploads accept txt, vtt, and srt. There is no speech to text. Speaker names have to already be in the file.
- Fireflies accepts the delivery when `FIREFLIES_WEBHOOK_SECRET` is unset. Set the secret before exposing the webhook.
- Approving a follow up files a Gmail draft when `GMAIL_ACCESS_TOKEN` is set. The app never calls the Gmail send endpoint. Without a token, the draft stays in this outbox.
- Column moves on the board stay in this app. They are not written back to Trello lists.
- Notion expects the database title property to be named `Name`, unless `NOTION_TITLE_PROPERTY` says otherwise.
- Google Sheets and Notion need a token you already have. This app does not run an OAuth consent screen.
- Slack, Notion, and Sheets calls happen only after a confirm click, and a failed call is reported as the HTTP status. Tokens are not logged, but a bad token just fails.
- Model output that is not the expected JSON falls back to the studio reader. The note on the meeting says so.
- The MCP endpoint is stateless and unauthenticated. `create_tasks` and `approve_followup` refuse unless `confirm` is true.
- The n8n workflow stops at extraction. It does not create tasks and does not send mail.
