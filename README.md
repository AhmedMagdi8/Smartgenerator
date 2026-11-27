# Easygenerator

Easygenerator is a TypeScript project with a NestJS API and a React frontend powered by Vite. The current starter runs locally without a database or API keys.

## Run with Docker Compose

With Docker running and Compose installed, run these commands from the repository root.

```bash
docker compose up --build -d
docker compose ps
```

- Open the [React frontend](http://127.0.0.1:5173/) in your browser.
- The [NestJS API](http://127.0.0.1:3000/) returns `Hello World!` at `GET /`.

Run `docker compose logs -f backend frontend` to follow startup logs. Run `docker compose up --build -d` again after changing source files or dependencies. Use `docker compose down` to stop the stack.

## Run locally with live reload

Use Node.js 26 LTS and npm. If you started the Compose stack, stop it first to free ports `3000` and `5173`.

From the repository root, install both apps' dependencies from their lockfiles.

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

Start NestJS in one terminal and Vite in another, both from the repository root.

```bash
# Terminal 1
npm --prefix backend run start:dev
```

```bash
# Terminal 2
npm --prefix frontend run dev
```

The API defaults to port `3000`. Open the URL Vite prints, normally `http://localhost:5173/`.

## Build and test

Run these commands from the repository root after installing dependencies.

```bash
# Backend lint, build, unit tests, and end-to-end tests
npm --prefix backend run lint
npm --prefix backend run build
npm --prefix backend test
npm --prefix backend run test:e2e

# Frontend lint and production build
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Project layout

| Path | Purpose |
| --- | --- |
| [`backend/`](backend/) | NestJS API, unit tests alongside the source, and end-to-end tests under `test/` |
| [`frontend/`](frontend/) | React app and Vite configuration |
| [`compose.yaml`](compose.yaml) | Local Docker services for both apps |
| [`AGENTS.md`](AGENTS.md) | Repository instructions for coding agents |
| [`backend/docs/backend-coding-standards.md`](backend/docs/backend-coding-standards.md) | Backend conventions |
| [`frontend/DESIGN.md`](frontend/DESIGN.md) | Frontend visual and interaction guidelines |
