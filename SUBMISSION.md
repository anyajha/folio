# Submission contents

Included in this folder:

- `README.md` — setup, run commands, supported workflow, and email-only workspace login details
- `ARCHITECTURE.md` — prioritized product slice, system shape, tradeoffs, and next steps
- `AI_WORKFLOW.md` — AI tools, changes made after review, and verification
- `WALKTHROUGH.txt` — walkthrough recording status and outline
- Next.js source, API routes, test, and dependency manifests

## Assignment checklist

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Create, rename, edit, format, save, and reopen documents | Implemented | Neon persistence; rich text supports emphasis, headings, lists, and tables |
| Upload a product-relevant file | Implemented | Imports `.txt`, `.md`, and `.docx` files up to 1 MB as editable documents |
| Share with another user and distinguish owned/shared documents | Implemented | Viewer/editor roles, owner controls, shared-document list, and notifications |
| Persist documents and sharing data | Implemented in code | Neon Postgres schema and seed are initialized by the API; current live deployment returned document API errors during smoke testing |
| Setup instructions, validation, errors, automated tests, architecture note | Included | See `README.md`, `ARCHITECTURE.md`, and `tests/` |
| Reviewer demo identities | Implemented in code | Switch among Anya, Gautham, and Srikanth from the sidebar; all use `@ajaia.demo` |
| AI-native workflow note | Included | See `AI_WORKFLOW.md` |
| Publicly usable deployment, Google Drive folder, walkthrough video, screenshots | Incomplete | Deployment URL exists but needs a successful database smoke test; the Drive folder, video, and screenshots are not supplied |

The demo identities only simulate accounts. They do not authenticate a person or protect real data.

Still needed for external review:

- **Google Drive folder:** not created or uploaded from this environment.
- **Live product URL:** https://folio-topaz-omega-53.vercel.app/ — the UI is deployed, but the latest smoke test found document API failures. Configure/verify `DATABASE_URL` in Vercel and retest persistence and sharing before sending the link to reviewers.
- **Walkthrough video URL:** not recorded yet. See `WALKTHROUGH.txt` for the 3–5 minute outline.

The app opens as `anya@ajaia.demo`; use the sidebar selector to switch to `gautham@ajaia.demo` or `srikanth@ajaia.demo`. Email ownership is not verified; see `README.md` and `ARCHITECTURE.md` before exposing it beyond a demo.
