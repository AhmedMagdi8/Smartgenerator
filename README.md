# Smartgenerator

Easygenerator is a TypeScript project with a NestJS API, MongoDB via Mongoose for user accounts and session records, Redis for active-session checks, and a React frontend powered by Vite.

## Backend configuration

Copy the example configuration before starting the backend locally or with Compose.

```bash
test -f backend/.env || cp backend/.env.example backend/.env
openssl rand -hex 32
```

Set `AUTH_JWT_SECRET` in `backend/.env` to the generated value. Set `AUTH_TRUSTED_ORIGIN` to the browser origins you use, including scheme and port. The example allows both `http://localhost:5173` and `http://127.0.0.1:5173` as a comma-separated list. Set `MONGODB_URI` and `REDIS_URL` for your local services. Compose supplies its own connection URLs.

## Run with Docker Compose

With Docker running and Compose installed, run these commands from the repository root.

```bash
docker compose up --build -d
docker compose ps
```

- Open the [Smartgenerator frontend](http://localhost:5173/) in your browser.
- The [NestJS API](http://127.0.0.1:3000/) returns `Hello World!` at `GET /`.

Run `docker compose logs -f backend frontend` to follow startup logs. Run `docker compose up --build -d` again after changing source files or dependencies. Use `docker compose down` to stop the stack.

Compose starts MongoDB and Redis before the API. MongoDB data lives in a named Docker volume. The Compose Redis instance keeps its cache in memory. After a Redis restart, the API restores active sessions from MongoDB as requests arrive.

## Run locally with live reload

Use Node.js 26 LTS and npm. If you started both apps in Compose, run `docker compose stop backend frontend` to free ports `3000` and `5173`.

From the repository root, install both apps' dependencies from their lockfiles.

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

Start MongoDB and Redis.

```bash
docker compose up -d mongodb redis
```

The example connects to `mongodb://127.0.0.1:27017/easygenerator` and `redis://127.0.0.1:6379`. If you already run either service, use its connection URL in `backend/.env` and start only the services you still need.

Start NestJS in one terminal and Vite in another, both from the repository root.

```bash
# Terminal 1
npm --prefix backend run start:dev
```

```bash
# Terminal 2
npm --prefix frontend run dev
```

Open [http://localhost:5173/](http://localhost:5173/) to create an account or sign in. Vite forwards same-origin `/auth/` requests to NestJS, which listens on port `3000` by default. Set `AUTH_API_TARGET` before starting Vite if NestJS listens elsewhere.

## Authentication API

See the [backend API reference](backend/docs/README.md) for request fields, error responses, and curl examples.

| Endpoint | Request | Success |
| --- | --- | --- |
| `POST /auth/signup` | JSON with `email`, `name`, and `password` | `201` with `{ id, email, name }` |
| `POST /auth/signin` | JSON with `email` and `password` | `200` with `{ id, email, name }` and a session cookie |
| `GET /auth/me` | Session cookie | `200` with `{ id, email, name }` |
| `POST /auth/logout` | Session cookie, if present | `204`, revokes the current session and clears the cookie |

Sign-up requires a valid email, a trimmed name of 3–100 characters, and a password of at least 8 characters containing a letter, a number, and a special character. Both auth endpoints accept passwords up to 128 characters. Invalid request bodies return `400`. A duplicate email returns `409`. Invalid credentials or a missing, invalid, expired, or revoked session on `/auth/me` return `401`.

All auth POST requests require an `Origin` header that exactly matches an entry in `AUTH_TRUSTED_ORIGIN`. A missing or unlisted origin returns `403`. Sign-up and sign-in each allow 10 attempts per IP per minute per backend process, then return `429`. Behind a reverse proxy, set `TRUST_PROXY` to the trusted proxy addresses or CIDR ranges so Express can identify client IPs. For a multi-instance deployment, apply a shared rate limit at the proxy.

Sign-in creates a MongoDB session record and sets a Redis key that expires at the JWT deadline. The API then sends a host-only `HttpOnly`, `Secure`, `SameSite=Lax` cookie for 15 minutes. `/auth/me` checks Redis for the session and reads the profile from MongoDB. On a Redis cache miss, it checks MongoDB and restores a matching session that is still active. Logout marks the session as revoked in Redis, records `endedAt` in MongoDB, then clears the cookie. A revoked session stays blocked even if its Redis entry is evicted. MongoDB's TTL index cleans up session records after their original expiration. When Redis is unavailable, operations that require it return `503`.

For deployment, serve the frontend build and forward `/auth/` to the API on the same HTTPS origin. Serve `index.html` for frontend routes such as `/sign-up` and `/welcome`, and set `AUTH_TRUSTED_ORIGIN` to that origin. The MongoDB user needs permission to create the email uniqueness and session TTL indexes when the app starts.

### Try the API over local HTTPS

Set `AUTH_TRUSTED_ORIGIN=https://localhost:3443` in `backend/.env` and restart the backend. With Caddy installed, run this local proxy and trust its development CA using [Caddy's local HTTPS setup](https://caddyserver.com/docs/automatic-https#local-https).

```bash
caddy reverse-proxy --from https://localhost:3443 --to http://127.0.0.1:3000 --internal-certs --disable-redirects
```

Use an email that has yet to be registered. The last request returns `401` after logout.

```bash
auth_origin=https://localhost:3443
cookie_jar=$(mktemp)

curl -i -H "Origin: $auth_origin" -H 'Content-Type: application/json' \
  -d '{"email":"alex@example.com","name":"Alex","password":"Example9!Password"}' \
  "$auth_origin/auth/signup"
curl -i -c "$cookie_jar" -H "Origin: $auth_origin" -H 'Content-Type: application/json' \
  -d '{"email":"alex@example.com","password":"Example9!Password"}' \
  "$auth_origin/auth/signin"
curl -i -b "$cookie_jar" "$auth_origin/auth/me"
curl -i -b "$cookie_jar" -c "$cookie_jar" -H "Origin: $auth_origin" \
  -X POST "$auth_origin/auth/logout"
curl -i -b "$cookie_jar" "$auth_origin/auth/me"
rm "$cookie_jar"
```

## Build and test

Run these commands from the repository root after installing dependencies. The backend end-to-end tests start the NestJS app and require MongoDB and Redis. The example uses a dedicated MongoDB database and Redis logical database 15.

```bash
# Backend lint, build, unit tests, and end-to-end tests
npm --prefix backend run lint
npm --prefix backend run build
npm --prefix backend test
MONGODB_URI=mongodb://127.0.0.1:27017/easygenerator_test \
  REDIS_URL=redis://127.0.0.1:6379/15 npm --prefix backend run test:e2e

# Frontend lint and production build
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Project layout

| Path | Purpose |
| --- | --- |
| [`backend/`](backend/) | NestJS API, unit tests alongside the source, and end-to-end tests under `test/` |
| [`frontend/`](frontend/) | React app and Vite configuration |
| [`compose.yaml`](compose.yaml) | Local Docker services for both apps, MongoDB, and Redis |
| [`AGENTS.md`](AGENTS.md) | Repository instructions for coding agents |
| [`backend/docs/backend-coding-standards.md`](backend/docs/backend-coding-standards.md) | Backend conventions |
| [`frontend/DESIGN.md`](frontend/DESIGN.md) | Frontend visual and interaction guidelines |
