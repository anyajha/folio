# Architecture and product decisions

## Product slice
Folio focuses on one complete collaboration loop: enter a workspace, create or import a document, edit and format it, persist changes, then share it with a teammate at a deliberate permission level. It intentionally avoids recreating all of Google Docs.

## Components
- **Client:** Next.js App Router page implemented as a React client component. A browser-native `contentEditable` editor provides the formatting toolbar. The page manages document navigation, dialogs, import, notifications, and serialized autosave.
- **API:** Next.js Route Handlers implement workspace identity, document list/create/read/update/delete, import, member search, share creation/removal, and unread-share notifications.
- **Persistence:** Neon Postgres stores workspace users, documents, and document shares. `lib/db.ts` performs idempotent schema bootstrap and seeds reviewer accounts/documents. `lib/workspace.ts` resolves the caller from a request header.
- **Content processing:** `lib/document-import.ts` converts TXT, Markdown, and DOCX to HTML. `lib/validation.ts` validates titles/roles and sanitizes rich text with an explicit formatting allowlist.
- **Tests:** Node's built-in test runner covers identity normalization, title/role validation, HTML sanitization, and import conversion.

## Request and data flow
1. The app opens as Anya; a sidebar selector switches among Anya, Gautham, and Srikanth, whose seeded identities share `ajaia.demo`.
2. API requests include the selected identity in `X-Folio-User-Email`.
3. Route handlers normalize the email, derive its domain, and ensure a workspace record exists.
4. Document queries restrict records to the workspace domain and either ownership or a share record. Mutations enforce ownership or editor permission.
5. Editor changes update the local draft and trigger debounced writes. Writes are serialized/flushed before navigation or account changes; the API sanitizes HTML before persistence.
6. Sharing is owner-only. A share row grants `viewer` or `editor` access and generates a notification for the recipient.

## Data model
- `collab_users`: email (primary key), display name, workspace domain.
- `documents`: text ID, title, HTML content, owner email, workspace domain, updated timestamp, last editor.
- `document_shares`: document ID, recipient email, role (`viewer` or `editor`), grant time, notification read timestamp.

Foreign keys connect documents and shares to workspace users. Indexes support the document-list path. Schema setup uses idempotent DDL and seeds a small demo workspace.

## Deliberate tradeoffs
- **Identity is not security.** There is no password or verified-email flow. The caller identity is supplied by the browser and can be forged; domain separation is not a trustworthy tenant boundary until authentication is added. The current flow is only suitable for a demo with non-sensitive content.
- **Editor scope is narrow.** `contentEditable` keeps the dependency footprint small but complex selection behavior, accessibility, and cross-browser consistency need further QA.
- **Import favors readable content.** DOCX images, comments, and page layout are not preserved. Imports are capped at 1 MB.
- **No live merge semantics.** Saves are debounced/serialized within one browser session, but there is no CRDT/OT, cross-user presence, or revision conflict detection.
- **Bootstrap on API request** simplifies reviewer setup; a mature deployment should use explicit migrations and controlled seed data.
- **Demo identity selector** makes review flows easy to exercise but is client-controlled and is not authentication.
- The live deployment UI loads, but database-backed API calls returned errors in the latest smoke test; check Vercel's `DATABASE_URL` configuration and test persistence/sharing again.

## Next 2–4 hours
1. Replace local-storage/header identity with authenticated sessions (managed auth or verified magic links); derive caller identity from a server-validated session.
2. Add document revisions/optimistic concurrency to prevent silent last-write-wins overwrites.
3. Add deployment smoke tests and controlled demo-data reset.
4. Run keyboard-only, screen-reader, paste, and cross-browser editor QA.
5. Add lightweight activity/version history before attempting live collaboration.
