# Smartgenerator API

The NestJS API listens at `http://localhost:3000` by default. See the [project README](../../README.md#run-locally-with-live-reload) for local setup. Browser clients can use relative `/auth/` URLs through the Vite proxy in development or a same-origin HTTPS proxy in production.

## Endpoints

| Method and path     | Request                                                        | Success                                           |
| ------------------- | -------------------------------------------------------------- | ------------------------------------------------- |
| `GET /`             | No headers or body required                                    | `200 OK` with `Hello World!`                      |
| `POST /auth/signup` | Trusted `Origin` and JSON with `email`, `name`, and `password` | `201 Created` with the user profile               |
| `POST /auth/signin` | Trusted `Origin` and JSON with `email` and `password`          | `200 OK` with the profile and a session cookie    |
| `GET /auth/me`      | Valid session cookie                                           | `200 OK` with the authenticated user's profile    |
| `POST /auth/logout` | Trusted `Origin` and the session cookie if present             | `204 No Content` and a header clearing the cookie |

### Request validation

Send sign-up and sign-in bodies as `application/json`. Both endpoints reject extra fields.

| Field      | Rules                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `email`    | Required for sign-up and sign-in. The API trims it, converts it to lowercase, and validates the format and 254-character limit.              |
| `name`     | Required for sign-up. It must contain 3–100 characters after trimming.                                                                       |
| `password` | Sign-up requires 8–128 characters with at least one letter, one digit, and one punctuation mark or symbol. Sign-in accepts 1–128 characters. |

### Profile response

Sign-up, sign-in, and the protected profile endpoint return the same JSON shape.

```json
{
  "id": "507f1f77bcf86cd799439011",
  "email": "alex@example.com",
  "name": "Alex Example"
}
```

### Origins and sessions

- The `Origin` header on every auth POST must exactly match an entry in `AUTH_TRUSTED_ORIGIN`. Entries include the scheme, hostname, and port when applicable. Configure multiple entries as a comma-separated list without trailing slashes.
- After creating an account, call sign-in to start a session. Sign-in sends the JWT in the host-only `__Host-easygenerator-session` cookie with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, and a 15-minute lifetime.
- Send the cookie on `/auth/me` and `/auth/logout`. Logout revokes the current session and clears the cookie. A logout request without a session cookie still returns `204` when the origin is trusted.
- Sign-in, profile, and logout responses from the controller include `Cache-Control: no-store`.
- Sign-in and sign-up each allow 10 requests per IP per 60 seconds per backend process. On `429`, wait for the number of seconds in the `Retry-After` header.

## Error responses

| Status                      | When it occurs                                                                                           |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `400 Bad Request`           | The sign-up or sign-in JSON is malformed or fails field validation.                                      |
| `401 Unauthorized`          | Sign-in credentials are invalid, or `/auth/me` receives a missing, invalid, expired, or revoked session. |
| `403 Forbidden`             | An auth POST has a missing or unlisted `Origin`.                                                         |
| `409 Conflict`              | The normalized sign-up email already exists.                                                             |
| `429 Too Many Requests`     | Sign-up or sign-in exceeds its rate limit.                                                               |
| `500 Internal Server Error` | An unexpected server error occurred.                                                                     |
| `503 Service Unavailable`   | Redis is unavailable during an operation that needs the session store.                                   |

Errors include a numeric `statusCode` and a `message`. Field validation returns `message` as an array of strings. Some responses also include an `error` field.

```json
{
  "statusCode": 403,
  "message": "Untrusted request origin",
  "error": "Forbidden"
}
```

## Try the auth flow with curl

Use an `origin` that appears in `AUTH_TRUSTED_ORIGIN`. Keep `localhost` for the local curl cookie flow, or follow the [local HTTPS setup](../../README.md#try-the-api-over-local-https) and set both URLs to the HTTPS origin.

```bash
api=http://localhost:3000
origin=http://localhost:5173
email="api-test-$(date +%s)@example.com"
cookie_jar=$(mktemp)

# Sign up and sign in
curl -sSi -w '\n' "$api/auth/signup" -H "Origin: $origin" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$email\",\"name\":\"Alex Example\",\"password\":\"Example9!Password\"}"
curl -sS -w '\nHTTP %{http_code}\n' -c "$cookie_jar" \
  "$api/auth/signin" -H "Origin: $origin" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$email\",\"password\":\"Example9!Password\"}"

# Read the profile, log out, then confirm the profile request returns 401
curl -sSi -w '\n' -b "$cookie_jar" "$api/auth/me"
curl -sSi -w '\n' -b "$cookie_jar" -c "$cookie_jar" -X POST \
  "$api/auth/logout" -H "Origin: $origin"
curl -sSi -w '\n' -b "$cookie_jar" "$api/auth/me"

rm -f "$cookie_jar"
```
