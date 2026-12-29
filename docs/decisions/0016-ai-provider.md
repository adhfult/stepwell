# 0016: Direct access to the approved AI provider

- Date: 2026-10-11
- Status: accepted

## Context
Stepwell may use AI in background data jobs and, later, in a student-facing
helper. Students may be 13 to 17 (decision 0002), so protecting their data
takes priority over cost or response time. Decision 0015 ruled out paid
services for reading scholarship pages. The owner accepts small API costs
for generating career summaries from public data.

## Decision
- Only server code and import jobs may call the approved provider directly
  through its official SDK. Keep requests out of the browser.
- **No resellers or proxies** (services that resell or relay other
  companies' models), not even for background jobs over public data. We can't know
  what they keep or for how long, reselling keys usually breaks the model
  maker's terms, and a proxy that disappears mid-run costs more than it saves.
- **No gateway in between** (Vercel AI Gateway, OpenRouter): each one is
  another company that handles requests.
- Each AI use gets its own spec. Background jobs come first: text written
  ahead of time, from public data, reviewed by the owner, so students never
  wait. A student-facing helper comes after the first round of real students,
  with per-user daily limits (roadmap item 7).
- Keep the API key secret. Import jobs read it through
  `src/jobs/env.ts`; the app reads it through `src/lib/env.ts` only once a
  feature in the app needs it.

## Alternatives considered
- Google Gemini: the free tier may use prompts to improve Google's products,
  which rules it out with teen users. The paid tier doesn't; it is the named
  fallback if the approved provider stops meeting these requirements.
- Groq (open models, fast): check its data terms before use; second fallback.
- Local Ollama (free): about 9 minutes a page on the owner's PC (decision
  0015), too slow for ~1,000 careers.
- Resellers: cheaper per token, unknown data handling (see Decision).

## Consequences
- One new dependency and one new secret.
- AI-written text must say so in its source line, alongside the attribution
  for the data it was written from (O*NET still asks for its own).
- Switching to a fallback means a new decision and a small code change; no
  provider-neutral wrapper is built ahead of time.
