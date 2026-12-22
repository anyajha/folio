# Folio

Folio is a lightweight collaborative document workspace built for the Ajaia product-engineering exercise. It focuses on one complete loop: create or import a document, edit and format it, autosave to Postgres, then share it with a teammate as a viewer or editor.

## Live review
- **Production app:** Deployment for the latest documentation commit completed successfully on Vercel. Copy the public app domain from the deployment's **Visit** action; the deployment details are at https://vercel.com/anyajhas-projects/folio/316PujeDPxcBRaSwhuMe83KDtBa6. The public domain is not yet recorded here.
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

## Reviewer test accounts

The database bootstrap seeds these passwordless demo identities:

| Name | Email | Suggested test |
|---|---|---|
| Anya | anya@ajaia.demo | Owner; create and share documents |
| Gautham | gautham@ajaia.demo | Has editor access to the seeded Project brief |
| Srikanth | srikanth@ajaia.demo | Teammate for viewer-share tests |

Enter an email on the welcome screen. The selected identity is remembered in the current browser. All seeded accounts use the `ajaia.demo` workspace domain. A new address at the same domain can also join the demo workspace.

**Security warning:** this is not production authentication. Email ownership is not verified; the browser stores the chosen identity and sends it in the `X-Folio-User-Email` request header. A visitor can impersonate another address. Do not store real or sensitive data. API routes still check ownership, share roles, and workspace domain, but those controls cannot make an unverified identity trustworthy.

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

The app is structured for Vercel. Import `anyajha/folio`, configure `DATABASE_URL` in the Vercel Production environment (and Preview if needed), and deploy `main`. Add the exact production domain to this README only after visiting it and testing the database-backed flows.

## Scope and limitations

Email-only identity is a demo shortcut; replace it with authenticated server sessions before production. There is no real-time co-editing, comments, version history, or conflict resolution. DOCX conversion prioritizes readable text over media/layout fidelity. The editor uses browser-native `contentEditable`, which needs further accessibility and cross-browser QA. See [ARCHITECTURE.md](./ARCHITECTURE.md) for tradeoffs and next steps.
