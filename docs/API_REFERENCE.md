# CampusFix REST API Reference

## Base URL and conventions

Local development base URL: `http://localhost:5000/api/v1`

Production base URL: **Pending backend deployment**.

All endpoints use JSON unless an image endpoint explicitly accepts raw image bytes. Protected endpoints require:

```http
Authorization: Bearer <JWT>
Content-Type: application/json
```

Registration, login and health checks are public. All other API routes require authentication. Role and ownership rules are enforced by the backend.

### Success response

```json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {}
}
```

List responses may include a `meta` object with pagination details.

### Error response

```json
{
  "success": false,
  "message": "A human-readable explanation",
  "code": "MACHINE_READABLE_ERROR_CODE"
}
```

HTTP status codes are used to distinguish validation, authentication, authorization, missing-resource, rate-limit and server errors. Production responses do not expose internal stack traces.

## Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a student account |
| POST | `/auth/login` | Public | Authenticate and receive a JWT |
| GET | `/auth/me` | Authenticated | Retrieve the current account |

Registration body:

```json
{
  "name": "Aminata Student",
  "email": "student@example.com",
  "password": "Use-a-strong-password"
}
```

Public registration always creates the `student` role. A client-supplied `role` or other unknown property is rejected. Passwords must contain at least 8 characters and cannot exceed bcrypt's 72-byte input limit.

Login body:

```json
{ "email": "student@example.com", "password": "Use-a-strong-password" }
```

The API returns an access token and safe user details. Invalid credentials use a generic authentication error. Login and registration are limited to 10 attempts per IP per 15 minutes.

## Health checks

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health/live` | Public | Process liveness |
| GET | `/health/ready` | Public | Database readiness; returns 503 if MongoDB is not connected |
| GET | `/health` | Public | Compatibility readiness endpoint |

## Issues

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/issues` | Student | Create a report |
| GET | `/issues` | Authenticated; results role-scoped | List and search issues |
| GET | `/issues/:id` | Authenticated; ownership/assignment/admin policy | Retrieve one issue |
| PUT | `/issues/:id` | Owner of pending issue or administrator | Update permitted issue fields |
| DELETE | `/issues/:id` | Owner of pending issue or administrator | Delete permitted issue |
| PATCH | `/issues/:id/assign` | Administrator | Assign or reassign an issue |
| PATCH | `/issues/:id/status` | Administrator or assigned maintenance staff | Advance workflow status |
| GET | `/issues/assignment-workload` | Administrator | List active maintenance workload |
| POST | `/issues/:id/image` | Owner of pending issue or administrator | Upload/replace issue image |
| DELETE | `/issues/:id/image` | Owner of pending issue or administrator | Remove issue image |

### Create issue body

```json
{
  "title": "Broken electrical socket",
  "description": "The socket beside the main lecture hall entrance is not working.",
  "category": "64f000000000000000000001",
  "location": "Main Lecture Hall",
  "priority": "high"
}
```

The server supplies the reporter, initial `pending` status and ticket number. Clients cannot set `reportedBy`, `assignedTo`, `status`, histories, resolution or rejection data. Title length is 5–120 characters; description is 20–5,000; location is 2–160. Priority values: `low`, `medium`, `high`, `urgent`.

### Issue list query parameters

| Parameter | Accepted values / behaviour |
| --- | --- |
| `page` | Integer, 1 to 1,000,000; default 1 |
| `limit` | Integer, 1–100; default 10 |
| `status` | `pending`, `under_review`, `assigned`, `in_progress`, `resolved`, `rejected` |
| `priority` | `low`, `medium`, `high`, `urgent` |
| `category` | MongoDB ObjectId |
| `search` | Literal case-insensitive search in ticket number, title, description and location |
| `dateFrom`, `dateTo` | Valid `YYYY-MM-DD` UTC calendar dates; inclusive date range |
| `sortBy` | `createdAt`, `updatedAt`, `priority`, `ticketNumber` |
| `sortOrder` | `asc` or `desc` |
| `sort` | Legacy `newest` or `oldest` option |

The response metadata includes `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`, `nextPage` and `previousPage`. Search input is treated as literal text. Students only see their own issues; maintenance staff only see issues assigned to them; administrators can see all issues.

### Assignment body

```json
{
  "assignedTo": "64f000000000000000000004",
  "note": "Please inspect the socket and report findings."
}
```

The target must be an active maintenance account. Reassignments close the previous assignment event and append a new one. Duplicate assignment to the current assignee is rejected.

### Status update body

```json
{ "status": "in_progress", "note": "Inspection has started." }
```

For `resolved` or `rejected`, `note` must contain at least 10 characters. For resolution it becomes the resolution summary; for rejection it becomes the rejection reason. The API stores the acting account and timestamp. Terminal statuses cannot be changed.

### Image upload

Send raw bytes, not JSON or multipart form data, with one of these content types:
- `image/jpeg`
- `image/png`
- `image/webp`

Maximum image size: 5 MB. The API validates the file signature, not just the declared content type. SVG, GIF and arbitrary file types are not accepted. Cloudinary must be configured on the backend.

## Categories

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/categories` | Authenticated | List active categories; administrators can filter inactive/all |
| GET | `/categories/:id` | Authenticated | Retrieve category |
| POST | `/categories` | Administrator | Create category |
| PATCH | `/categories/:id` | Administrator | Update category |
| DELETE | `/categories/:id` | Administrator | Deactivate category |

Create body:

```json
{
  "name": "Electrical",
  "description": "Electrical faults and lighting issues",
  "color": "#f59e0b",
  "icon": "lightbulb",
  "sortOrder": 1
}
```

Slugs are generated from category names and must be unique. Category deletion deactivates the record rather than physically deleting it.

## Comments

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/issues/:issueId/comments?page=1&limit=20&sort=oldest` | Issue-access policy | List issue conversation |
| POST | `/issues/:issueId/comments` | Issue-access policy | Add comment |
| PATCH | `/comments/:id` | Author or administrator | Edit comment |
| DELETE | `/comments/:id` | Author or administrator | Delete comment |

Create/edit body:

```json
{ "body": "The maintenance team has been notified." }
```

Comment body is 2–2,000 characters. The server supplies immutable issue and author references. Students can access conversations on their own reports, maintenance staff on their assigned issues, and administrators on all issues.

## User administration

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/users` | Administrator | Paginated user directory |
| GET | `/users/:id` | Administrator | Retrieve account |
| PATCH | `/users/:id` | Administrator | Update account fields |

Directory query parameters: `page`, `limit` (max 100), `search` (name/email), `role` (`student`, `admin`, `maintenance`), `status` (`active`, `inactive`), and `sort` (`newest`, `oldest`, `name`).

Update body may contain one or more of `name`, `phone`, `role`, and `isActive`. Passwords, email identity and internal fields cannot be changed through this endpoint. Administrators cannot demote/deactivate themselves or demote/deactivate the last active administrator. Accounts are deactivated rather than hard-deleted.

## Dashboard

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/dashboard` | Authenticated | Role-specific dashboard summary |

- Student: own issue totals, status/priority counts and five recent reports.
- Administrator: global issue totals, status/priority and category breakdowns, recent issues, active maintenance staff and open workload.
- Maintenance: assigned workload and counts for assigned, in-progress, resolved and rejected issues, plus recent assigned work.

Dashboard scope is derived from the authenticated user; a client cannot request another account's dashboard.

## API-wide security and limits

- Global API rate limit: 120 requests per IP per 15 minutes; health checks are exempt.
- Authentication rate limit: 10 requests per IP per 15 minutes.
- JSON body maximum: 1 MB; URL-encoded body maximum: 16 KB.
- Production trusts one reverse-proxy hop for client IP resolution; development/test does not trust forwarded IP headers.
- CORS allows the configured `CLIENT_URL`, the stable `https://campusfix-utg.pages.dev` origin, and HTTPS deployment hostnames ending in `.campusfix-utg.pages.dev`; unrelated origins remain blocked.
- API errors use stable JSON response codes. Production hides internal stack traces.
