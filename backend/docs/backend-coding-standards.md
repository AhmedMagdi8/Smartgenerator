# Backend coding standards

Organize code by NestJS feature. Keep the sign-up and sign-in flow in an auth module with clear owners for HTTP handling, business rules, and persistence.

## Responsibilities

| Component | Responsibility |
| --- | --- |
| Controller and DTOs | Validate the request shape, call the service, and map the result to the API response. |
| Service | Own the registration and sign-in rules and coordinate dependencies. |
| Repository | Own database queries and persistence mapping when the feature uses a database. |
| Module | Wire dependencies and export providers that other features need. |

## Design patterns

- Use constructor injection for service dependencies. Register providers in the feature module.
- Start with a concrete repository when database queries need a dedicated owner. Introduce a repository interface when multiple implementations or an ORM-independent boundary make it useful.
- Use an adapter when an external API or SDK needs translation into application terms. Use a strategy when the application actually selects among interchangeable behaviors.

## Authentication and tests

- Validate untrusted input at the HTTP boundary. Hash passwords before saving them and keep passwords and hashes out of API responses. Keep credentials and tokens out of logs.
- Keep account uniqueness consistent under concurrent registration. If a database owns uniqueness, enforce it there and map a conflict to the documented API response.
- Cover successful sign-up and sign-in, invalid input, duplicate registration, and invalid credentials with focused tests. Use end-to-end tests to verify the HTTP contract.
