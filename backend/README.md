# CampusFix Backend

The CampusFix backend is a REST API built with Node.js, Express 5 and MongoDB
through Mongoose. It follows a layered architecture so HTTP routing, request
handling, business rules, persistence and shared infrastructure remain
separate as the project grows.

## Requirements

- Node.js 20 or later
- npm
- MongoDB Atlas database

## Local setup

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env`.
3. Set the MongoDB Atlas URI and a random JWT secret of at least 32 characters.
4. Start the development server with `npm run dev`.

Never commit `.env` or share database credentials.

## Environment variables

| Variable | Description |
| --- | --- |
| NODE_ENV | `development`, `test` or `production` |
| PORT | HTTP port (defaults to 5000) |
| MONGODB_URI | MongoDB connection URI |
| JWT_SECRET | Random secret reserved for signing authentication tokens |
| CLIENT_URL | Exact frontend origin permitted by CORS |

## Health endpoints

- `GET /api/v1/health/live` — confirms that the HTTP process responds.
- `GET /api/v1/health/ready` — confirms that MongoDB is connected; returns HTTP 503 otherwise.
- `GET /api/v1/health` — compatibility readiness endpoint.

## Standard response shapes

Success responses use `success`, `message` and `data`, with optional `meta`.
Error responses use `success: false`, `message` and a stable machine-readable
`code`. Detailed error information is limited to non-production environments.

## Tests

Run the automated test suite with:

```bash
npm test
```

Tests use Node.js' built-in test runner and do not require a live MongoDB server.


## User management (administrator only)

- \`GET /api/v1/users\` — paginated account directory; supports \`page\`, \`limit\`, \`search\`, \`role\`, \`status=active|inactive\`, and \`sort=newest|oldest|name\`.
- \`GET /api/v1/users/:id\` — retrieve an account.
- \`PATCH /api/v1/users/:id\` — update \`name\`, \`phone\`, \`role\`, or \`isActive\`.

Password hashes are excluded from directory and detail queries. Administrators cannot change their own role or deactivate themselves, and the final active administrator cannot be demoted or deactivated. Accounts are deactivated rather than hard-deleted so issue ownership and history remain intact.

## Category management (authenticated catalogue; administrator writes)
- `GET /api/v1/categories` — active categories for all authenticated users; administrators may request `status=inactive|all`, `search`, and `sort=name|oldest|newest|custom`.
- `GET /api/v1/categories/:id` — retrieve a category; inactive records are visible only to administrators.
- `POST /api/v1/categories` — create a category (admin only).
- `PATCH /api/v1/categories/:id` — update name, description, color, icon, sort order or active state (admin only).
- `DELETE /api/v1/categories/:id` — deactivate a category (admin only). Records are retained to preserve issue history.

Issues now reference categories by MongoDB ObjectId. New issues and category changes must reference an active category.

## Issue management and tracking

- Issues receive an immutable human-readable reference such as `CF-2026-A1B2C3D4E5F6` when created. The reference is uniquely indexed for tracking and support conversations.
- Issue and assignee identifiers are validated in the service layer before database access, returning a consistent `400 INVALID_IDENTIFIER` response instead of leaking database cast errors.
- Issue records retain reporter, category, assignment and status-history relationships.

