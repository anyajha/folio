# Folio

Folio is a lightweight collaborative document workspace built for the Ajaia product-engineering exercise. It focuses on one complete loop: create or import a document, edit and format it, autosave to Postgres, then share it with a teammate as a viewer or editor.

## Live review
- **Production app:** https://folio-q924l8kfa-anyajhas-projects.vercel.app/

- **Source:** https://github.com/anyajha/folio
- **Walkthrough:** See [WALKTHROUGH.txt](./WALKTHROUGH.txt); replace its placeholder with the unlisted recording URL.

## Stack
- Next.js App Router, React, TypeScript
- Neon Postgres via `@neondatabase/serverless`
- Browser-native `contentEditable` editor and formatting controls
- `marked` (Markdown), `mammoth` (DOCX), and `sanitize-html`
- Node.js built-in test runner

## Local setup

Requirements: Node.js 20.19+, npm, and a Neon Postgres database (free tier is sufficient).

```bash
git clone https://github.com/anyajha/folio.git
cd folio
npm install
```

Create `.env.local` in the project root:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

Use a Neon connection string. Never commit this file or paste its value into a public issue/chat. On the first database-backed API request, Folio idempotently creates its application schema and demo workspace records; no separate SQL migration is required.

Start locally:

```bash
npm run dev
```

Open http://localhost:3000.

### Demo accounts

The workspace opens as Anya. Use the **Switch demo account** selector in the lower-left sidebar to switch among:

- Anya — `anya@ajaia.demo`
- Gautham — `gautham@ajaia.demo`
- Srikanth — `srikanth@ajaia.demo`

All three accounts share the `ajaia.demo` workspace. The selector simulates identity for review; there is no password or verified authentication, so do not use this as production authentication.

**Security warning:** the browser sends the selected identity in the `X-Folio-User-Email` request header. A visitor can impersonate any seeded account. Do not store real or sensitive data. API routes check ownership, share roles, and workspace domain, but those controls cannot make an unverified identity trustworthy.

## Supported workflow

- Create, rename, edit, autosave, reopen, and delete documents.
- Format text with bold, italic, underline, headings, ordered/unordered lists, font and color controls, and tables.
- Import `.txt`, `.md`, and `.docx` files up to 1 MB. Markdown formatting and basic Word text/formatting are converted to editable HTML. Images, comments, and exact page layout are not preserved.
- Share one or multiple owned documents with a teammate as viewer or editor; remove shares as owner.
- View shared documents and share notifications; show last editor metadata.
- Sanitize saved rich-text HTML server-side with an allowlist.

## Checks

```bash
npm test
npm run lint
npm run build
```

## Deployment

The app is structured for Vercel. Configure `DATABASE_URL` in the Production environment (and Preview if needed), and deploy `main`. The current deployment is [folio-topaz-omega-53.vercel.app](https://folio-topaz-omega-53.vercel.app/); the UI loads, but database-backed document API requests failed in the latest smoke test. Verify the Vercel database configuration and test persistence/sharing before reviewer use. The Google Drive folder and walkthrough video are not included yet; see [SUBMISSION.md](./SUBMISSION.md).

## Scope and limitations

Email-only identity is a demo shortcut; replace it with authenticated server sessions before production. There is no real-time co-editing, comments, version history, or conflict resolution. DOCX conversion prioritizes readable text over media/layout fidelity. The editor uses browser-native `contentEditable`, which needs further accessibility and cross-browser QA. See [ARCHITECTURE.md](./ARCHITECTURE.md) for tradeoffs and next steps.
