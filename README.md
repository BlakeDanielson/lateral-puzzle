# Lateral

A yes/no lateral-thinking puzzle game with 50 scenarios, an OpenAI host, and two complete interfaces: **Evidence desk** and **A different angle**. Switch themes without losing a question, hint, draft, or solved puzzle.

## Play and develop

Requires Node.js 22+. The puzzle catalog needs no database; optional adult accounts use Supabase and subscriptions use Stripe.

```sh
npm install
cp .env.example .env
# Set OPENAI_API_KEY in .env, then:
npm start
```

Open http://localhost:8787. Leave the key empty to use the limited practice mode (hints, reveals, and basic keyword-based theory checking). Live AI mode uses GPT-6 Luna by default, with low reasoning effort and a 300-token output ceiling. Override `OPENAI_MODEL` if needed. Keys are server-only and never committed.

- Evidence desk: `/?theme=desk`
- A different angle: `/?theme=angle`
- Link a puzzle: `/?theme=desk&puzzle=airlock`
- Earlier presentation studies: `/mockups`

## Puzzle storage: simple, free, versioned

`data/puzzles.json` is the single source of truth. Add or edit a record and push a commit; Vercel deploys the updated collection. It costs no separate database subscription. Keep unique IDs stable so saved progress continues to work.

Each puzzle has a premise, canonical solution, optional authoritative facts, three hints, difficulty, category, display theme, practice criteria, and provenance. `GET /api/puzzles` returns only public fields. Solutions and facts are bundled into server functions, not the static website. The selected GitHub repository is public, so someone deliberately browsing the repository can read the answers; this is spoiler management, not DRM.

The library includes fresh game-specific wording of familiar mechanisms and newly composed scenarios. It does not reproduce a book or bulk-import a third-party collection. Provenance describes wording, not ownership of an underlying idea. The [research report](docs/puzzle-research.md) has exact book, PDF, archive, and licensing leads. A reading link is not permission to republish its text.

## Vercel

The project uses static files in `public/` and Node serverless functions in `api/`. `vercel.json` configures the root page, headers, and function durations. The build runs the tests and bundles the account client with esbuild. No build-generated browser bundle contains the private puzzle data.

Set these variables in the Vercel project, for Production and Preview:

- `OPENAI_API_KEY`: secret
- `OPENAI_MODEL`: `gpt-6-luna`

Changes to environment variables require a new deployment. The local development server and Vercel functions use the same backend implementation.

## Checks

```sh
npm test
```

Tests also cover verified authentication, paid membership checks, customer ownership, checkout reuse, and unauthenticated guide rejection. Tests cover catalog structure and unique IDs, spoiler-free public payloads, saved-progress migration, library filters, conversation context, request validation, hint/reveal behavior, and rejection of unexpected model prose.

`scripts/evaluate-host.mjs` performs optional paid API smoke tests. See `design/model-evaluation.json` for the initial 12-case model comparison, not a full accuracy benchmark. API costs include any reasoning tokens.

## Behavior and limits

Progress is stored in this browser's local storage. It is not account-based or synchronized across devices or between localhost and the production hostname. Both themes share the same storage and preserve the earlier prototype's progress format.

The host gets canonical facts plus the last six question/answer pairs for follow-ups. It returns only an allowed verdict; hints and explicit reveals are deterministic. Alternative explanations may exist, and AI judgments can be wrong.

Question length is capped at 600 characters. AI calls have a timeout, an output-token cap, and a best-effort per-IP limiter (15/minute per server instance). That limiter is not distributed across Vercel instances and is not a hard spend cap. Set provider spend controls for a public launch; durable rate limiting can be added later without changing puzzle storage.

## Facilitator account rollout

`/account` supports email-link login, explicit saved-progress import/restore, and server-verified paid guide access. It is initially unlisted and enrollment defaults closed. This is not automatic progress sync. The game and three sample sessions remain free.

Production server variables: `SUPABASE_SECRET_KEY` and `STRIPE_SECRET_KEY` (Sensitive, server only), plus optional `STRIPE_PRICE_ID`. Never put these in a public-prefixed variable. The Supabase publishable key and URL are intentionally public; RLS isolates user progress, and billing mappings have no client grants.

Set `AUTH_ENABLED=true` only after SMTP and sign-in checks. Set `PAYMENTS_ENABLED=true` only after billing tests and Stripe activation. Use a separate sandbox environment for payment tests. Live Stripe access checks run for each protected request; a success redirect never grants access. Billing outages fail closed. No webhook is required for the current on-demand access check.

See `docs/business/setup-status.md` for current launch prerequisites. Public account rollout and billing end-to-end checks remain incomplete.
