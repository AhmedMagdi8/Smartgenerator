# Backend development

- Follow the [backend coding standards](docs/backend-coding-standards.md) when implementing or reviewing backend changes.
- Keep the backend ESM. Use `.js` extensions for relative TypeScript imports.
- Use Vitest. Keep unit tests beside the code and end-to-end tests in `test/`.
- Run `npm run test:e2e` from `backend/` when changing an HTTP endpoint.
