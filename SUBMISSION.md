# Submission checklist

## Included in this repository
- [x] Source code — Next.js app, API routes, Neon database/bootstrap layer, import and validation helpers.
- [x] `README.md` — local setup, run instructions, demo identities, features, limitations.
- [x] `ARCHITECTURE.md` — system shape, data flow, data model, tradeoffs, next steps.
- [x] `AI_WORKFLOW.md` — tools, AI contribution, human review decisions, verification commands.
- [x] Automated tests — `tests/validation.test.mjs` and `tests/document-import.test.mjs`.
- [x] `WALKTHROUGH.txt` — 3–5 minute recording outline and URL placeholder.

## External items to finish before submission
- [ ] **Google Drive folder link:** Not created. Google Drive integration is unavailable in this workspace; upload the repository/export and demo media to one Drive folder manually.
- [ ] **Live product URL:** Vercel reports the latest docs commit deployment as **success / completed**. Open the [deployment details](https://vercel.com/anyajhas-projects/folio/316PujeDPxcBRaSwhuMe83KDtBa6), click **Visit**, and copy the public domain into the URL section below. Deployment status alone is not a smoke test; open the app and verify Neon-backed create/read/update/share.
- [ ] **Walkthrough video URL:** Record a 3–5 minute walkthrough, upload as unlisted, and replace the placeholder in `WALKTHROUGH.txt`.
- [ ] **Screenshots/demo GIF:** Capture welcome, editor/formatting, import, share dialog, and shared recipient view; put them in `assets/`.
- [ ] **Final checks:** Run `npm test`, `npm run lint`, and `npm run build` on the final revision.

## Reviewer test accounts
These passwordless identities are seeded by the database bootstrap:

| Name | Email | Suggested review |
|---|---|---|
| Anya | `anya@ajaia.demo` | Owner; create and share |
| Gautham | `gautham@ajaia.demo` | Seeded editor access on Project brief |
| Srikanth | `srikanth@ajaia.demo` | Teammate for viewer-share tests |

All three belong to `ajaia.demo`. Enter the email in the welcome screen; the browser remembers the selected identity. A new address at the same domain can also join the workspace.

**Security caveat:** identity is not authenticated. Any visitor can enter another user's email. Do not use real/sensitive content. API permission checks demonstrate the workflow but do not prevent identity impersonation.

## Feature status reflected in source
- **Implemented:** document create/read/update/delete, title editing, rich-text formatting, autosave, TXT/MD/DOCX import (1 MB cap), workspace member search, owner-controlled viewer/editor sharing, share notifications, server-side HTML sanitization, demo workspace seed data, validation/import tests.
- **Incomplete/not implemented:** verified accounts, secure multi-tenant isolation, real-time co-editing, comments, revision history/conflict resolution, full-fidelity DOCX media/layout, production migration/monitoring workflow.
- **Next 2–4 hours:** implement authenticated sessions; add optimistic concurrency and deployment smoke tests; run accessibility/editor QA; capture screenshots and record walkthrough.

## URLs
- Repository: https://github.com/anyajha/folio
- Production: **PENDING — copy from Visit on the [successful Vercel deployment](https://vercel.com/anyajhas-projects/folio/316PujeDPxcBRaSwhuMe83KDtBa6)**
- Walkthrough: **PENDING — see WALKTHROUGH.txt**
