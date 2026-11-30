# Meeting to Execution

Turn a meeting transcript into owners, dates, tasks, and follow up drafts. Built by [Omnific Hand](https://github.com/TEHILLA-O) for a fictional product studio, Marlow, that is running eight client projects.

You paste a transcript, upload a `.txt`, `.vtt`, or `.srt` file, or receive a Fireflies webhook. The reader pulls decisions, action items, owners, due dates, and open questions. Relative dates such as "Friday", "next Tuesday", and "end of month" are resolved from the meeting day. You review the list, then create tasks. Follow up notes are drafted per attendee and stay unsent until you approve them.

```mermaid
flowchart TD
  source[Paste, upload, or Fireflies] --> save[Meeting saved]
  save --> extract[Extract decisions, actions, owners, dates, questions]
  extract --> review[Review screen]
  review --> tasks[Create tasks after confirm]
  review --> mail[Approve follow up drafts]
  tasks --> board[Trello or the mock board]
  mail --> outbox[Gmail draft or the studio outbox]
```

Nothing is sent on its own. Task creation and every outgoing note wait for a confirm click.

## Screens

Home, with the eight projects and the sample meetings:

![Studio home](docs/screenshots/home.png)

The review screen. Transcript, action list, and a follow up draft sit together before anything is pushed:

![Review screen](docs/screenshots/meeting.png)

The task board:

![Task board](docs/screenshots/board.png)

The same home on a phone:

![Phone home](docs/screenshots/mobile.png)

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are required. The sample studio is already loaded: Solace weekly is waiting for review, Kite and Halcyon already have tasks, and Atlas is an unread transcript. Until `ADMIN_PASSWORD` is set, the demo is read only and the banner says so.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Environment variables

Leave these empty for the read only demo. See `.env.example`. None of them require a credit card.

| Variable | Effect |
| --- | --- |
| `DATABASE_URL` | Postgres (Neon or Supabase free tier). Without it, the studio stays in memory. |
| `ADMIN_PASSWORD` | At least 8 characters. Signs an httpOnly cookie for the admin role. |
| `API_KEY` | At least 16 characters. Scripts, n8n, and MCP must send `x-api-key` or `Authorization: Bearer`. |
| `CORS_ORIGINS` | Extra browser origins, comma separated. Same origin is always allowed. |
| `SENTRY_DSN` | Sends server error messages to Sentry. The free developer plan is enough. |
| `AI_PROVIDER` | `gemini`, `groq`, `openai`, or `rules`. If unset, the first available key is used. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini free tier. Default model `gemini-2.0-flash`. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Groq free tier. Default model `llama-3.3-70b-versatile`. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | ChatGPT. Default model `gpt-4o-mini`. |
| `FIREFLIES_WEBHOOK_SECRET` | When set, `POST /api/webhooks/fireflies` must send `x-fireflies-signature: sha256=<hmac of the raw body>`. |
| `TRELLO_API_KEY`, `TRELLO_TOKEN`, `TRELLO_LIST_ID` | Create real cards after confirm. |
| `GMAIL_ACCESS_TOKEN` | Approve files a Gmail draft. The send endpoint is never called. |
| `SLACK_BOT_TOKEN`, `SLACK_CHANNEL_ID` | Approve posts one Slack message. |
| `NOTION_TOKEN`, `NOTION_DATABASE_ID` | Save note creates a page. Title property defaults to `Name` (`NOTION_TITLE_PROPERTY`). |
| `GOOGLE_ACCESS_TOKEN`, `GOOGLE_SHEET_ID`, `GOOGLE_SHEET_RANGE` | Log actions appends rows. |
| `APP_BASE_URL` | Public origin for links, the sitemap, and n8n. Defaults to `http://localhost:3000`. |

## Production deploy

1. Create a free Postgres database on [Neon](https://neon.tech) or [Supabase](https://supabase.com). Copy the pooled connection string into `DATABASE_URL`.
2. From this repo run `npm run db:migrate`, then `npm run db:seed` if you want the sample studio in that database.
3. Set `ADMIN_PASSWORD` to a long password. Sign in at `/sign-in` before changing meetings, tasks, or drafts.
4. Set `API_KEY` if n8n, MCP, or another script will write. Put the same value in n8n as `API_KEY`.
5. Set `APP_BASE_URL` to the public https origin. Add any extra front end origin to `CORS_ORIGINS`.
6. Deploy on Vercel with those variables. No variable is required for a read only demo.
7. Check `GET /api/health`. `storage` should be `postgres`, `database` should be `ready`, and each integration should say `live` or `demo`.
8. Optional, still free: `GEMINI_API_KEY` or `GROQ_API_KEY` for a model, `SENTRY_DSN` for errors, and the Trello, Gmail, Slack, Notion, Sheets, or Fireflies keys when you want those adapters to leave demo mode.

The admin role is the only signed in role. Everyone else is a viewer. Outgoing mail is still a draft until a person approves it.

## API

`GET /api` lists the routes. The main ones:

- `POST /api/pipeline` saves a transcript and extracts it. It does not create tasks and does not send mail.
- `POST /api/meetings/upload` accepts a txt, vtt, or srt file.
- `POST /api/meetings/:id/extract` reads again.
- `PATCH /api/meetings/:id` saves review edits.
- `POST /api/meetings/:id/tasks` with `{ "confirm": true, "actionItemIds": [] }`.
- `POST /api/followups/:id/approve` with `{ "confirm": true }`. Files a draft. Never sends.
- `POST /api/webhooks/fireflies` is the Fireflies adapter.
- `POST /api/mcp` is a stateless MCP endpoint (`initialize`, `tools/list`, `tools/call`).

MCP tools: `list_meetings`, `get_meeting`, `ingest_transcript`, `list_tasks`, `create_tasks`, `approve_followup`. The last two refuse unless `confirm` is true.

## n8n

Import [`n8n/workflow.json`](n8n/workflow.json). A webhook and a Monday morning schedule both normalize the payload and `POST` it to `/api/pipeline`. Set `APP_BASE_URL` in n8n, and set `API_KEY` to the same value as the app when that key is turned on. The workflow stops at extraction so a person can still review tasks and mail in the app.

## Case study

Marlow's Tuesday Solace weekly used to end in a notebook. Six people left with verbal commitments and no shared list. The transcript named a launch decision, six actions, and two open questions, with deadlines spoken as "Friday", "tomorrow", and "next Tuesday".

Meeting to Execution reads that transcript from the meeting day, puts an owner on each action, and drafts a note for each person who owns work or raised a question. The delivery lead checks the list, creates the tasks, and approves the notes. The mail stays a draft. The board shows what is still open on Kite, Halcyon, and the rest of the eight projects.

This is a fictional studio and a fictional week. It is here to show the workflow, not a measured client result.

## Limits

See [FAILURES.md](FAILURES.md). The short version: memory storage unless Postgres is set, one shared admin password, an English reader that needs an explicit commitment, and no automatic send.
