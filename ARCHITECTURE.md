# Architecture and product choices

## The slice

Folio focuses on one everyday loop: open a shared workspace, write and format a useful document, see it save, then bring in a teammate. The workspace is intentionally small: a document list, a single-page editor, and an ownership-aware share dialog. Seeded demo identities share the `ajaia.demo` workspace and can be switched from the sidebar; email domains partition document access and teammate search.

## Shape of the system

- **UI:** Next.js App Router client UI with a focused `contentEditable` editor and a small formatting toolbar. Formatting is persisted as HTML so reopening a document preserves headings, lists, and emphasis.
- **API:** Next.js Route Handlers implement document list/create/read/update/delete and owner-only share management.
- **Persistence:** Neon Postgres stores workspace profiles, documents, and document shares. The API bootstraps the schema idempotently; domain scope, ownership, and edit permission are checked in database operations.
- **Import and safety:** `.txt`, `.md`, and `.docx` files (up to 1 MB) are parsed on the server into editable HTML; Mammoth extracts Word text/basic formatting while Markdown keeps headings, emphasis, and lists. The API sanitizes imported and saved HTML against a strict formatting allowlist before persistence. Pasted content is inserted as plain text.

## Deliberate tradeoffs

- A sidebar selector for three seeded demo identities replaces verified authentication for this demo. The selected identity is client-provided, so users can impersonate accounts; workspace-domain filtering is not an authentication or security boundary.
- `contentEditable` plus browser formatting commands keeps the editor dependency-free and appropriate to a short assignment. It is a useful starter, not a substitute for a mature editor's selection model, accessibility, and cross-browser behavior.
- Import intentionally targets readable document content rather than full file fidelity: Word images, comments, and page layout are not preserved, and arbitrary attachments are out of scope.
- Saves are debounced, serialized, and flushed before switching documents or accounts so navigation does not discard a pending edit. The UI surfaces a failure state. Concurrent live co-editing and conflict resolution are out of scope.

## Next 2–4 hours

1. Replace unverified email entry with real authentication and derive the caller from a signed session, not a request field.
2. Add revision-aware writes and a lightweight activity/version history to prevent silent overwrites.
3. Evaluate the editor with keyboard-only and screen-reader testing, then adopt a structured editor if the product needs collaboration or comments.
4. Add deployment smoke tests and revision-aware writes before expanding collaboration features.
