# Folio

Folio is a small, shared document workspace for teams that want to get ideas out of chat and into one calm, editable place. It is built with Next.js, TypeScript, and Neon Postgres.

## Run locally

### Requirements

- Node.js 20.19 or newer
- A Neon Postgres database (a free Neon account is sufficient)

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root and add your Neon connection string:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   ```

   Use the connection string for a development branch. Do not commit `.env.local`.

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). On the first API request, Folio creates its application tables and starter documents. No separate migration command is needed.

### Workspace login

Enter a company email on the login page. Folio groups users by the domain after `@` (for example, `anya@paypal.com` and `dev@paypal.com` share a workspace). No account selector exposes other users on the dashboard. Use the share dialog's search to find teammates who have opened Folio with the same domain.

This is an email-only demo flow. It does not verify control of the address, so it must not be used as production authentication.

### Supported workflow

- Sign in with an email address; users with the same email domain share a workspace.
- Create, rename, edit, autosave, reopen, and delete documents. Documents show who last edited them and when.
- Format text with bold, italic, underline, headings, and ordered or unordered lists.
- Import `.txt`, `.md`, and `.docx` files up to 1 MB as editable documents. Markdown headings, emphasis, and lists are preserved. Word text and basic formatting are converted; images, comments, and precise page layout are not. Pasted content is inserted as plain text.
- Share one or multiple owned documents with a teammate who has opened Folio using an email from the same domain. Choose viewer or editor access; recipients see each file, its sharer, and access level in the notification popup. Owners can remove shares.
- Document HTML is sanitized on the server to allow only the editor's supported formatting tags.

### Checks

```bash
npm test
npm run lint
npm run build
```

## Deployment

The app is structured for Vercel deployment. Import the repository, add `DATABASE_URL` for the Neon database in the Vercel project settings, and deploy. The live URL, Google Drive folder, and walkthrough video are not included yet; see [SUBMISSION.md](./SUBMISSION.md) for the current delivery status.

## Scope and known limitations

This is a product slice, not production authentication: email entry is not verified, so users can impersonate another address and the domain-based separation is not a security boundary. The API does enforce document ownership, share permissions, and domain scoping based on the entered email. There is no live co-editing, comments, full version history, full-fidelity `.docx` conversion, or verified email invitation flow. See [ARCHITECTURE.md](./ARCHITECTURE.md) for the choices and suggested next steps.
