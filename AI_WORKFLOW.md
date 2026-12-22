# AI workflow note

## Tools used

- Copilot SDK in VS Code (AI coding assistant)
- Repository-native search, file inspection, patching, and local Node/Next.js checks

## Where AI helped

AI accelerated the initial implementation of the editor shell, the API route scaffolding, and the supporting documentation. It also helped turn the open-ended brief into a deliberately small document/edit/share workflow rather than a broad feature checklist.

## What I reviewed or changed

- I did not treat generated persistence or access checks as trusted by default: I added explicit owner/editor checks, input bounds, idempotent demo-account seeding, and server-side HTML sanitization.
- I changed the save flow to skip unchanged documents, serialize in-flight writes, and flush edits before navigation so a quick document or account switch does not discard pending work. Text paste/import also avoids carrying arbitrary HTML into the editor.
- I kept the UI to one coherent workspace and left out live co-editing, comments, and full-fidelity `.docx` conversion rather than shipping placeholder controls.

## Verification

The implementation includes automated tests for identity normalization, title bounds, permitted share roles, rich-text sanitization, `.txt`/`.md` conversion, and invalid `.docx` rejection. I also smoke-tested successful `.md` and basic `.docx` uploads through the local UI, including heading, list, and bold-text preservation. I ran the repository's test, lint, and production-build checks and confirmed the local app loads its persisted seeded workspace. The deployment and recorded walkthrough remain outstanding; they must be completed against a configured Neon branch and Vercel account before the submission can be considered externally reviewable.
