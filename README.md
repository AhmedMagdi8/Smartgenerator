# Smartgenerator

A React and TypeScript app for signing up, signing in, and reaching a protected welcome page. The NestJS API uses MongoDB for accounts and sessions and Redis for session checks.

## Set up the environment

From the repo root, copy the example if you don’t already have a `backend/.env` file.

```bash
cp backend/.env.example backend/.env
```

Set `AUTH_JWT_SECRET` in `backend/.env` to your own random value of at least 32 bytes. The example already trusts `http://localhost:5173`.

## Run with Docker

Start Docker, then run this from the repo root. Compose starts both apps, MongoDB, and Redis.

```bash
docker compose up --build -d
docker compose ps
```

Open the [frontend](http://localhost:5173/) to sign up and sign in. The [API](http://localhost:3000/) runs on port `3000`.

Run `docker compose logs -f backend` to see the API logs and `docker compose down` to stop the stack.

## Run locally with live reload

Use Node.js 26 and npm. If the full Docker stack is running, stop its app containers with `docker compose stop backend frontend`.

```bash
npm --prefix backend ci
npm --prefix frontend ci
docker compose up -d mongodb redis
```

If you already have MongoDB and Redis running locally, use their URLs in `backend/.env` and skip the Compose command.

Start the apps in two terminals from the repo root.

```bash
# Terminal 1
npm --prefix backend run start:dev
```

```bash
# Terminal 2
npm --prefix frontend run dev
```

## Test

With MongoDB and Redis running, run the backend unit and end-to-end tests from the repo root.

```bash
npm --prefix backend test
MONGODB_URI=mongodb://127.0.0.1:27017/smartgenerator_test \
  REDIS_URL=redis://127.0.0.1:6379/15 npm --prefix backend run test:e2e
```

Run `npm run lint` and `npm run build` from either app directory.

## More information

- [Backend API reference](backend/docs/README.md)
- [How I used AI](AI.md)
