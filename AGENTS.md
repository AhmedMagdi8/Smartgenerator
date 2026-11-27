# Easygenerator

- Use Node.js 26 and npm. Each app has its own package and lockfile.
- For NestJS work, use `backend/` and read `backend/AGENTS.md` if present.
  Group new backend code into Nest modules by feature.
- For React UI work, read `frontend/DESIGN.md` before editing.
  Reuse existing components and CSS variables where they cover the change.
- After backend changes, run `npm --prefix backend run build` and
  `CI=1 npm --prefix backend test`.
- After frontend changes, run `npm --prefix frontend run lint` and
  `npm --prefix frontend run build`.
