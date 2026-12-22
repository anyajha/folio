# Submission checklist

## Assignment checklist

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Create, rename, edit, format, save, and reopen documents | Implemented in code | Neon persistence; rich text supports emphasis, headings, lists, and tables |
| Upload a product-relevant file | Implemented in code | Imports `.txt`, `.md`, and `.docx` files up to 1 MB as editable documents |
| Share with another user and distinguish owned/shared documents | Implemented in code | Viewer/editor roles, owner controls, shared-document list, and notifications |
| Persist documents and sharing data | Implemented in code; live verification pending | Neon schema and seeds are initialized by API; production API failed in latest smoke test |
| Setup instructions, validation, errors, automated tests, architecture note | Included | See `README.md`, `ARCHITECTURE.md`, and `tests/` |
| Reviewer demo identities | Implemented in code | Switch among Anya, Gautham, and Srikanth from the sidebar; all use `@ajaia.demo` |
| AI-native workflow note | Included | See `AI_WORKFLOW.md` |
| Publicly usable deployment, Google Drive folder, walkthrough video, screenshots | Incomplete | Deployment UI exists but DB needs validation; Drive folder, video, and screenshots are not supplied |

## Included in this repository
- [x] Source code — Next.js app, API routes, Neon database/bootstrap layer, import and validation helpers.
- [x] `README.md` — local setup, run commands, demo identities, features, and limitations.
- [x] `ARCHITECTURE.md` — system shape, data flow, data model, tradeoffs, and next steps.
- [x] `AI_WORKFLOW.md` — tools, AI contribution, human review decisions, and verification.
- [x] Automated tests — validation, import, and demo-account coverage.
- [x] `WALKTHROUGH.txt` — 3–5 minute recording outline; video URL is still pending.

## External items to finish before submission
- [ ] **Google Drive folder:** not created or uploaded from this environment.
- [ ] **Live database smoke test:** https://folio-topaz-omega-53.vercel.app/ — UI loads, but the latest smoke test found document API failures. Configure/verify `DATABASE_URL` in Vercel, then test create/edit/share.
- [ ] **Walkthrough video URL:** not recorded yet. See `WALKTHROUGH.txt`.
- [ ] **Screenshots/demo GIF:** not captured.
- [x] **Local checks:** `npm test`, `npm run lint`, and `npm run build` passed for the demo-account switcher change.

## Reviewer test accounts
The database bootstrap seeds these demo identities, selectable in the sidebar:

| Name | Email | Suggested test |
|---|---|---|
| Anya | `anya@ajaia.demo` | Owner; create and share documents |
| Gautham | `gautham@ajaia.demo` | Seeded editor access on Project brief |
| Srikanth | `srikanth@ajaia.demo` | Teammate for viewer-share tests |

All three belong to `ajaia.demo`. The selector simulates identity only; it does not authenticate users or prevent impersonation. Do not use real/sensitive content.

## Feature status and next steps
- **Implemented in code:** document create/read/update/delete, title editing, rich-text formatting, autosave, TXT/MD/DOCX import (1 MB cap), workspace member search, owner-controlled viewer/editor sharing, share notifications, server-side HTML sanitization, and demo workspace seed data.
- **Incomplete/not implemented:** verified accounts, secure multi-tenant isolation, confirmed production database connectivity, real-time co-editing, comments, revision history/conflict resolution, full-fidelity DOCX media/layout, production migration/monitoring workflow.
- **Next 2–4 hours:** configure and smoke-test the live Neon database, record the walkthrough, capture screenshots, add authenticated sessions, then run accessibility/editor QA.

## URLs
- Repository: https://github.com/anyajha/folio
- Production: https://folio-topaz-omega-53.vercel.app/
- Walkthrough: **PENDING — see `WALKTHROUGH.txt`**
