# CampusFix — System Architecture and Database Design

## 1. System overview

CampusFix is a role-based campus issue reporting and resolution system. A student reports a problem with a title, description, category, location and priority. The report receives a unique ticket number. An administrator reviews the report and can assign work to an active maintenance account. Assigned maintenance staff update progress and record the outcome. The application retains status, assignment, resolution and rejection audit information.

## 2. High-level architecture

```mermaid
flowchart LR
    U[Student / Administrator / Maintenance Staff] -->|HTTPS| FE[React + Vite Frontend]
    FE -->|JSON REST API + JWT| API[Express 5 API]
    API --> AUTH[JWT Authentication + Role / Ownership Policies]
    AUTH --> CTRL[Controllers]
    CTRL --> SVC[Services / Business Rules]
    SVC --> ODM[Mongoose]
    ODM --> DB[(MongoDB Atlas)]
    SVC -->|Signed server-side asset operations| IMG[Cloudinary]
    API -->|Health checks| HOST[Render - configured, deployment pending]
    FE -->|Static site - configured| NET[Netlify - deployment pending]
```

The frontend and backend communicate over the versioned REST API. MongoDB Atlas stores application records. Cloudinary stores issue image assets; the API keeps the Cloudinary asset URL and public identifier in the issue record. The repository contains hosting configuration for the planned platforms, but public service creation and end-to-end verification are still pending.

## 3. Backend layered design

The backend separates responsibilities:

| Layer | Responsibility |
| --- | --- |
| Routes | Declare HTTP methods, URL patterns and middleware order. |
| Middleware | Authenticate tokens, authorize roles, validate input, apply rate limits and handle errors. |
| Validators | Define strict request contracts using Zod. |
| Controllers | Translate HTTP requests into service calls and HTTP responses. |
| Services | Enforce business rules, ownership, workflow transitions and persistence operations. |
| Models | Define Mongoose schemas, references, defaults, validation and indexes. |
| Config | Validate environment variables and establish MongoDB connections. |
| Utils | Shared error, response, password and shutdown helpers. |

The route layer does not contain application business logic. Services are the main location for workflow and data-access decisions.

## 4. User roles and access control

| Capability | Student | Administrator | Maintenance |
| --- | --- | --- | --- |
| Register a public account | Yes (creates student role) | No public role selection | No public role selection |
| View own reported issues | Yes | Yes, all issues | No, only assigned issues |
| Create issue | Yes | No | No |
| Edit/delete issue | Own pending issue only | All issues, subject to workflow rules | No |
| Assign/reassign issues | No | Yes | No |
| Update issue status | No | Yes | Assigned issues only |
| Manage users | No | Yes | No |
| Manage categories | Read active catalogue | Full management | Read active catalogue |
| Comment on an issue | Own reported issue | All issues | Assigned issue |
| Manage own comment | Yes | Yes | Yes |
| Manage another user's comment | No | Yes | No |
| Manage issue image | Own pending issue | Any issue | No |
| View dashboard | Own reports | Global summaries | Assigned workload |

Authentication verifies a signed JWT and then loads the current active user record from MongoDB. Authorization uses that current record, rather than trusting role values sent by the client. Ownership checks are applied by backend services.

## 5. Issue lifecycle

The supported statuses are:

- `pending`: newly submitted by a student.
- `under_review`: being assessed by an administrator.
- `assigned`: allocated to a maintenance account.
- `in_progress`: assigned maintenance work has started.
- `resolved`: work is complete and a resolution summary has been recorded.
- `rejected`: the report has been declined and a reason has been recorded.

The service validates each transition. A maintenance user may progress an issue assigned to that account from `assigned` to `in_progress`, then to `resolved`. Administrators can review, assign, reassign, reject, or return eligible work to review. Resolved and rejected issues are terminal in the current implementation.

Every status history entry records the status, acting user, optional note and timestamp. Assignment history records the assignee, assigning administrator, handover note, assignment time and release information. Resolution and rejection records retain the explanation, actor and timestamp.

## 6. MongoDB data model

### User

- `name`: display name (2–80 characters).
- `email`: normalized lowercase unique email.
- `password`: bcrypt hash; excluded from ordinary queries and JSON output.
- `phone`: optional contact number.
- `role`: `student`, `admin` or `maintenance`.
- `isActive`: account activation flag.
- `createdAt`, `updatedAt`: Mongoose timestamps.

### Issue

- `ticketNumber`: immutable unique human-readable reference.
- `title`, `description`, `location`.
- `category`: reference to Category.
- `priority`: `low`, `medium`, `high` or `urgent`.
- `status`: one of the six workflow statuses.
- `reportedBy`: immutable reference to User.
- `assignedTo`: optional reference to User.
- `assignmentHistory`, `statusHistory`: embedded audit histories.
- `resolution`, `rejection`: embedded terminal outcome details.
- `image`: optional Cloudinary URL and public ID.
- `createdAt`, `updatedAt`.

### Category

- `name`, generated normalized `slug`, `description`.
- `color`, `icon`, `sortOrder`.
- `isActive`: inactive categories are hidden from normal user catalogue results.
- `createdBy`: reference to the creating User.
- `createdAt`, `updatedAt`.

### Comment

- `issue`: immutable reference to Issue.
- `author`: immutable reference to User.
- `body`: trimmed text (2–2,000 characters).
- `createdAt`, `updatedAt`.

### Entity relationships

```mermaid
erDiagram
    USER ||--o{ ISSUE : reports
    USER o|--o{ ISSUE : receives_assignment
    CATEGORY ||--o{ ISSUE : classifies
    ISSUE ||--o{ COMMENT : contains
    USER ||--o{ COMMENT : writes
    USER ||--o{ CATEGORY : creates
```

Interpretation:
- One student can report many issues; each issue has exactly one reporter.
- One maintenance account can be assigned many issues; an issue can have zero or one current assignee. Previous assignment events are retained in the issue's embedded assignment history.
- One category can classify many issues; each issue references one category.
- One issue can have many comments; each comment belongs to one issue.
- One user can author many comments; each comment has one author.
- One administrator can create many categories; each category stores its creator.

Status and assignment histories, plus resolution and rejection details, are embedded within Issue because they form part of the issue's audit lifecycle.

## 7. Indexing and query behaviour

The schemas define indexes for common access patterns:
- User email uniqueness.
- Category slug uniqueness and active/sort ordering.
- Issue ticket number uniqueness.
- Issue lists by reporter and creation time.
- Assigned issue lists by assignee, status and creation time.
- Issue status/priority and category timelines.
- Comment timelines by issue and author.

Issue lists support bounded pagination, status/priority/category filters, date ranges, literal case-insensitive search and deterministic sorting. Student queries are scoped to the authenticated reporter; maintenance queries are scoped to the authenticated assignee.

## 8. Security controls

- Passwords are hashed using bcryptjs with 12 salt rounds.
- JWTs use HS256 with issuer and audience validation.
- Public registration cannot assign privileged roles.
- Backend routes enforce role and ownership restrictions.
- Strict Zod schemas reject unknown fields and privileged-field injection.
- Helmet applies baseline HTTP security headers.
- CORS permits the configured frontend origin only.
- API rate limiting is configured globally and more strictly for authentication.
- JSON and URL-encoded request bodies have size limits.
- Production error responses suppress internal stack traces and validation details.
- Cloudinary credentials are server-side only; uploaded image signatures are checked and file size/type are restricted.
- The default rate-limit store is in-memory and must be replaced with a shared store if the API is horizontally scaled.

## 9. Deployment configuration and target architecture

| Component | Platform | Repository configuration | Required production settings |
| --- | --- | --- | --- |
| React frontend | Netlify | Root `netlify.toml`: base `frontend`, build `npm ci && npm run build`, publish `dist`, SPA fallback | `VITE_API_URL` set to the Render API base URL ending in `/api/v1` |
| Express backend | Render | Root `render.yaml`: root directory `backend`, build `npm ci`, start `npm start`, readiness check | `MONGODB_URI`, `JWT_SECRET`, exact Netlify `CLIENT_URL`; optional all-or-none Cloudinary settings |
| Database | MongoDB Atlas | External managed database | Dedicated least-privilege database user and restricted network access |
| Image storage | Cloudinary | External managed asset provider | Cloud name, API key and API secret configured on backend only |

The hosting configuration is committed, but the services have not yet been created or verified. Follow [DEPLOYMENT.md](DEPLOYMENT.md) for setup and production smoke tests. Do not describe the application as live until frontend implementation and end-to-end production verification are complete.
