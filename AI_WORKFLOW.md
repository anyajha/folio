# AI workflow note

## Tools used
- ChatGPT for product scoping, implementation planning, code review prompts, troubleshooting, and documentation refinement.
- GitHub repository tools/workflow for inspecting the project and maintaining reviewer documentation.
- Local Node.js, npm, Next.js, and the repository's test/lint/build commands for verification.
- Neon Postgres and Vercel for database and hosting setup.

## Where AI helped
AI helped translate a broad “Google Docs-like” brief into a smaller end-to-end document workflow: workspace identity, document editing, autosave, import, and permission-aware sharing. It accelerated implementation scaffolding and review of route handlers, database bootstrap, validation, and documentation.

## Human review and deliberate choices
- Kept one coherent document workflow rather than adding shallow replicas of comments, real-time cursors, and version history.
- Reviewed the identity model and explicitly documented that email-only selection and a client-supplied header are impersonable, not production authentication.
- Kept owner/editor/viewer checks in server routes and HTML sanitization with a narrow tag/style allowlist.
- Bounded titles, rich-text size, supported import formats, and upload size. Plain-text import escapes HTML rather than interpreting it.
- Chose readable-content DOCX import over claiming full-fidelity document conversion.
- Retained debounced/serialized saves and flush-before-navigation behavior; deferred cross-user conflict resolution.

## Verification
The repository includes Node test-runner tests for email normalization, workspace-domain derivation, title/share-role validation, HTML sanitization, TXT/Markdown conversion, and malformed DOCX rejection.

Run these on the final commit:

```bash
npm test
npm run lint
npm run build
```

Record the actual results and Node version after running these commands. The existence of tests/docs does not prove the hosted deployment has been smoke-tested; verify the production URL and database-backed create/edit/share flow separately before submission.
