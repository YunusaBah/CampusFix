# CampusFix Backend

The CampusFix backend is a versioned REST API built with Node.js, Express 5 and MongoDB through Mongoose. It uses a layered architecture with routes, middleware, Zod validators, controllers, services and models.

For the complete project overview, architecture, data model and endpoint reference, see the repository [README](../README.md), [architecture guide](../docs/ARCHITECTURE.md) and [API reference](../docs/API_REFERENCE.md).

## Requirements

- Node.js 24 (same major version used by GitHub Actions)
- npm
- MongoDB Atlas database

## Local setup

From the repository root:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Edit `.env` locally. Required variables:

| Variable | Description |
| --- | --- |
| `NODE_ENV` | `development`, `test` or `production` |
| `PORT` | HTTP port; defaults to 5000 |
| `MONGODB_URI` | MongoDB connection URI |
| `JWT_SECRET` | Random JWT signing secret; minimum 32 characters |
| `JWT_EXPIRES_IN` | JWT lifetime; defaults to `1d` |
| `CLIENT_URL` | Exact frontend origin allowed by CORS |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

The three Cloudinary variables are optional for non-image workflows, but must either all be set or all be omitted. Keep all secrets in the backend environment only. Never commit `.env` or expose backend secrets through React's `VITE_*` variables.

Start the API:

```powershell
npm run dev
```

Start command for production:

```powershell
npm start
```

## Health endpoints

- `GET /api/v1/health/live` — confirms the HTTP process is responding.
- `GET /api/v1/health/ready` — confirms MongoDB is connected; returns HTTP 503 otherwise.
- `GET /api/v1/health` — compatibility readiness endpoint.

## Tests

```powershell
npm test
```

Tests run using Node.js' built-in test runner. The current suite contains 168 tests and does not require a live MongoDB instance or real Cloudinary credentials. Provider-specific image operations are tested with test doubles; a real upload smoke test requires valid Cloudinary configuration.

## Security notes

- Passwords are hashed with bcryptjs and excluded from ordinary query and serialization output.
- JWT verification checks the algorithm, issuer and audience; authentication reloads the current active account from MongoDB.
- Zod validators reject unknown request fields and malformed identifiers.
- Backend services enforce role, ownership and issue workflow rules.
- Helmet, exact-origin CORS, request size limits and API rate limits are enabled.
- Production error responses do not expose stack traces or validation internals.
- The in-memory rate-limit store is suitable for the current single-instance setup; use a shared store before horizontal scaling.
