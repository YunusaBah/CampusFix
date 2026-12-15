# CampusFix Backend

The CampusFix backend is a REST API built with Node.js, Express 5 and MongoDB through Mongoose. It follows a layered architecture so HTTP routing, request handling, business rules, persistence and shared infrastructure remain separate as the project grows.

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
| CLIENT_URL | Exact frontend origin permitted by CORS |\n| CLOUDINARY_CLOUD_NAME | Cloudinary cloud name (optional; configure with both credentials below) |\n| CLOUDINARY_API_KEY | Cloudinary API key (server-side only) |\n| CLOUDINARY_API_SECRET | Cloudinary API secret (server-side only; never expose to React) |

## Health endpoints
- `GET /api/v1/health/live` — confirms that the HTTP process responds.
- `GET /api/v1/health/ready` — confirms that MongoDB is connected; returns HTTP 503 otherwise.
- `GET /api/v1/health` — compatibility readiness endpoint.

## Standard response shapes
Success responses use `success`, `message` and `data`, with optional `meta`. Error responses use `success: false`, `message` and a stable machine-readable `code`. Detailed error information is limited to non-production environments.

## Tests
Run the automated test suite with:
```bash
npm test
```
Tests use Node.js' built-in test runner and do not require a live MongoDB server.

## User management (administrator only)
- `GET /api/v1/users` — paginated account directory; supports `page`, `limit`, `search`, `role`, `status=active|inactive`, and `sort=newest|oldest|name`.
- `GET /api/v1/users/:id` — retrieve an account.
- `PATCH /api/v1/users/:id` — update `name`, `phone`, `role`, or `isActive`.
Passwords are excluded from directory and detail queries. Administrators cannot change their own role or deactivate themselves, and the final active administrator cannot be demoted or deactivated. Accounts are deactivated rather than hard-deleted.

## Category management
- `GET /api/v1/categories` — active categories for authenticated users; administrators may request inactive/all categories.
- `GET /api/v1/categories/:id` — retrieve a category.
- `POST /api/v1/categories`, `PATCH /api/v1/categories/:id`, `DELETE /api/v1/categories/:id` — administrator-only category management. Delete deactivates rather than removes.
Issues reference categories by MongoDB ObjectId and must use an active category when created or updated.

## Issue management
- `POST /api/v1/issues` — student submits an issue.
- `GET /api/v1/issues` — role-scoped, filtered and paginated issue list.
- `GET /api/v1/issues/:id` — issue detail.
- `PUT /api/v1/issues/:id` and `DELETE /api/v1/issues/:id` — permitted edits/deletion.
- `PATCH /api/v1/issues/:id/status` — administrator or assigned maintenance staff updates workflow status.
Issues receive immutable references such as `CF-2026-A1B2C3D4E5F6`. Status changes are retained in `statusHistory`.

## Issue assignment management (administrator only)
- `GET /api/v1/issues/assignment-workload` — active maintenance staff with counts of assigned and in-progress issues. Use this to balance work before assignment.
- `PATCH /api/v1/issues/:id/assign` — assign or reassign an issue; body: `{ "assignedTo": "<maintenance-user-id>", "note": "Optional handover note" }`.
Only active maintenance accounts are eligible. Reassignments close the previous assignment record and append a new one to `assignmentHistory`; assigning an issue to its current assignee is rejected. Returning assigned work to review releases the active assignment while preserving its audit record.

## Issue workflow and resolution tracking
- `PATCH /api/v1/issues/:id/status` — advance an issue through the permitted status transitions.
- A transition to `resolved` must include a resolution summary of at least 10 characters in `note`. The API records the summary, resolving user and timestamp in `resolution`.
- A transition to `rejected` must include a reason of at least 10 characters in `note`. The API records the reason, rejecting user and timestamp in `rejection`.
- Resolution and rejection records are returned with issue details, including the responsible user's name and email.
- `resolved` and `rejected` are terminal states; they cannot be changed through the current workflow.

## Comment management
All comment routes require a valid bearer token. Students may comment on issues they reported; maintenance staff may comment on issues currently assigned to them; administrators may access all issue conversations.
- `GET /api/v1/issues/:issueId/comments?page=1&limit=20&sort=oldest` — retrieve a paginated issue conversation. `sort` accepts `oldest` or `newest`.
- `POST /api/v1/issues/:issueId/comments` — add a comment; body: `{ "body": "The maintenance team has been notified." }`.
- `PATCH /api/v1/comments/:id` — edit a comment. Only its author or an administrator may edit it.
- `DELETE /api/v1/comments/:id` — delete a comment. Only its author or an administrator may delete it.
Comment author and issue references are assigned by the server and cannot be supplied or changed by clients. Comment text is trimmed and limited to 2–2,000 characters. Each record retains creation and update timestamps.

## Role-based dashboards
- `GET /api/v1/dashboard` — returns a dashboard summary based only on the authenticated account; clients cannot select another account or role.
- Students receive their own issue totals, status and priority counts, and five most recent reports.
- Administrators receive global issue totals, status and priority counts, category breakdown, five most recent issues, active maintenance staff count, and open-work total.
- Maintenance staff receive counts and recent issues currently assigned to their account, including assigned, in-progress, resolved, and rejected workload totals.
- All status and priority buckets are returned with zero values when empty. Dashboard summaries are generated with grouped MongoDB aggregation and recent issue queries; no dashboard endpoint exposes another user's private issue list.

### Issue search, filters and pagination
The issue list accepts the following validated query parameters:
- `page` and `limit` — 1-based page number and page size (1–100; page numbers are bounded).
- `search` — case-insensitive literal search across ticket number, title, description and location. Search operators are escaped and cannot inject regular expressions.
- `status`, `priority`, and `category` — combine workflow, priority and category filters.
- `dateFrom` and `dateTo` — optional inclusive UTC calendar-day bounds against issue creation time; the end date includes the full day.
- `sortBy` — `createdAt`, `updatedAt`, `priority`, or `ticketNumber`; `sortOrder` accepts `asc` or `desc`.
- The legacy `sort=newest|oldest` parameter remains supported for existing clients.
The response metadata includes `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`, `nextPage`, and `previousPage`. Results always remain scoped to the authenticated student's reports or the maintenance user's assignments; administrators can search all issues.


## Issue image uploads (Cloudinary)
- `POST /api/v1/issues/:id/image` — upload or replace an issue image. Send the image bytes as the raw request body with `Content-Type: image/jpeg`, `image/png`, or `image/webp`; maximum size is 5 MB.
- `DELETE /api/v1/issues/:id/image` — remove the current image.
- Students may upload/remove images only on their own pending issues. Administrators may manage images on any issue; maintenance accounts cannot change images.
- The backend validates the file signature as well as the declared media type. SVG, GIF, documents, arbitrary URLs and client-provided Cloudinary public IDs are rejected.
- Cloudinary credentials remain server-side. The API signs upload and deletion requests and stores Cloudinary's HTTPS delivery URL and returned public ID in the issue's existing `image` field.
- Replacement saves the new MongoDB reference before deleting the previous asset. If saving fails, the newly uploaded asset is cleaned up. Issue deletion also performs best-effort image cleanup.
- Configure all three Cloudinary variables together. If absent, image operations return `503 IMAGE_STORAGE_UNAVAILABLE`.


## API security and request limits
- Helmet sets baseline HTTP security headers, and the API does not disclose the Express `X-Powered-By` header.
- CORS permits only the exact frontend origin configured by `CLIENT_URL`; credentials are enabled for that origin only.
- A global in-memory rate limit allows 120 API requests per client IP in a rolling 15-minute window. Health endpoints are excluded so hosting-platform probes remain available.
- Registration and login retain a stricter limit of 10 attempts per client IP per 15 minutes. Both limiters return HTTP 429 with stable JSON error codes and standard `RateLimit` headers.
- JSON request bodies are limited to 1 MB; URL-encoded bodies are limited to 16 KB and nested URL-encoded objects are disabled. Issue image raw bodies have their separate 5 MB limit.
- Production trusts one reverse-proxy hop for client-IP resolution (Render's deployment proxy). Local development and tests do not trust forwarded IP headers.
- Production error responses do not expose stack traces or validation details. Unexpected server errors return a generic message.
- The default rate-limit store is process-local memory. If the API is later scaled across multiple instances, configure a shared rate-limit store so clients share one request budget.
