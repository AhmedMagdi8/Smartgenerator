# How I used AI

I used Codex while building Smartgenerator. I set the scope and requirements, worked through the backend and frontend in separate commits, and used AI to implement changes, debug local issues, and write documentation.

## Where AI helped

- **Backend.** Codex helped with the NestJS auth module, including sign-up and sign-in validation, password hashing, JWT cookies, the protected profile endpoint, and logout. It also helped wire up Redis session checks and add end-to-end coverage for expired sessions, revoked sessions, and cache misses.
- **Frontend.** Codex helped build the TypeScript sign-up and sign-in forms, connect them to the API, and handle the protected welcome page and logout.
- **Logging and docs.** Codex added request and error logging with NestJS’s built-in `Logger` and helped write the [API reference](backend/docs/README.md). We checked the documented curl flow against the local backend.

## What worked well

I gave Codex backend coding standards and the NestJS module layout I wanted. We used constructor injection and organized code by feature, with DTOs for request validation, guards for origin and session checks, services for business rules, and repositories for persistence. [Backend coding standards](backend/docs/backend-coding-standards.md)

For the frontend, I gave Codex separate guidelines for code organization and visual design. We grouped the forms, API calls, and validation under the auth feature, put the welcome page under onboarding, and reused the shared layout and CSS variables. The design file guided the typography, spacing, and visual style. [Frontend guidelines](frontend/AGENTS.md) · [Design system](frontend/DESIGN.md)

Being specific about session behavior helped. I asked for an `HttpOnly`, `Secure` JWT cookie, Redis for protected-route session checks, MongoDB writes at sign-in and logout, and a MongoDB fallback on Redis cache misses.

## What I had to rework

Actually there is nothing the task was pretty straightforward