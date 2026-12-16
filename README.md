# CampusFix

CampusFix is a campus issue reporting and resolution platform being developed for the University of The Gambia (UTG). It is the Internet and Web Programming II group project built around the MERN stack.

The goal is to give students a structured way to report campus maintenance problems, let administrators review and assign reports, and let maintenance staff record progress and resolution. Each issue has a trackable ticket number and an auditable workflow.

> **Current development status (15 December 2026):** The backend API and automated test suite are implemented through Component 15. Component 16 documentation and Component 17 hosting configuration are prepared. The React directory still contains the Vite starter screen; the application frontend, live hosting, final screenshots and final PDF submission report are still pending. Repository configuration does not mean the application has been deployed or verified online.

## Project requirements and stack

| Layer | Technology |
| --- | --- |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Backend runtime | Node.js |
| API framework | Express 5 |
| Authentication | JWT (HS256) |
| Password hashing | bcryptjs |
| Request validation | Zod |
| Frontend | React 19 + Vite |
| UI framework | Bootstrap 5 and Bootstrap Icons |
| Frontend routing | React Router |
| API client | Axios |
| Forms | React Hook Form + Zod |
| Notifications | React Hot Toast |
| Charts | Recharts |
| Image storage | Cloudinary |
| Frontend hosting | Netlify (configuration prepared) |
| Backend hosting | Render (Blueprint prepared) |
| CI | GitHub Actions |

## Main user roles

- **Student:** register and sign in, submit campus issues, view and track their own reports, attach an image while the report is pending, and participate in permitted issue conversations.
- **Administrator:** view and manage campus reports, manage user accounts and issue categories, assign work to active maintenance staff, and monitor system-wide dashboard statistics.
- **Maintenance staff:** view issues assigned to them, communicate on those issues, update work progress, and record a resolution.

Public registration creates student accounts only. Privileged roles are managed through protected administrator operations; clients cannot select their own role during registration.

## Issue workflow

`pending → under_review → assigned → in_progress → resolved`

An administrator may reject a report during review. The current terminal states are `resolved` and `rejected`. Resolution and rejection require explanatory notes and retain the responsible account and timestamp. Assignment changes are recorded in assignment history.

## Repository structure

```text
CampusFix/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment and MongoDB configuration
│   │   ├── controllers/     # HTTP request/response handling
│   │   ├── middleware/      # Authentication, roles, validation, errors, limits
│   │   ├── models/          # Mongoose schemas and indexes
│   │   ├── routes/          # REST endpoint declarations
│   │   ├── services/        # Business rules and persistence operations
│   │   ├── utils/           # Shared helpers and API response utilities
│   │   └── validators/      # Zod request schemas
│   ├── tests/               # Automated backend tests
│   ├── .env.example
│   └── README.md
├── frontend/
│   ├── src/
│   ├── public/
│   ├── .env.example
│   └── README.md
├── docs/
│   ├── API_REFERENCE.md
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   ├── PROJECT_REPORT.md
│   └── SCREENSHOTS.md
├── netlify.toml
├── render.yaml
└── README.md
```

## Local development

### Prerequisites

- Node.js 24 (the CI workflow tests on Node.js 24)
- npm
- A MongoDB Atlas database and database user
- A Cloudinary account if testing image upload/removal against the real provider

### Backend

Open PowerShell in the repository root:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Edit `backend/.env` locally. Set a valid MongoDB Atlas connection URI, a randomly generated JWT secret containing at least 32 characters, and the frontend origin. Configure all three Cloudinary variables together if using image storage. Never commit `.env`, paste secrets into chat, or expose Cloudinary's API secret in frontend variables.

Start the API:

```powershell
npm run dev
```

The API defaults to `http://localhost:5000`. Health endpoints:

- `GET http://localhost:5000/api/v1/health/live`
- `GET http://localhost:5000/api/v1/health/ready`

Run backend tests:

```powershell
npm test
```

The current backend test suite contains 168 passing tests. The test suite uses Node's built-in test runner and test doubles; it does not require the live Atlas database or real Cloudinary credentials.

### Frontend

The frontend package is a React/Vite scaffold and is not yet the completed CampusFix user interface. Once frontend development is implemented:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_URL` to the backend API base URL (local default: `http://localhost:5000/api/v1`). Only public configuration belongs in `VITE_*` variables. Never put database, JWT signing, or Cloudinary secret credentials in the frontend.

## Hosting configuration

The repository contains:
- `netlify.toml` for the Netlify frontend build, publish directory and SPA route fallback.
- `render.yaml` for the Render Node web service, backend root directory, start command, health check and environment-variable declarations.
- [Deployment runbook](docs/DEPLOYMENT.md) with platform setup, secret ownership, Atlas network-access guidance and production verification checklist.

These files prepare the hosting configuration only. Create the services, supply private environment values in the provider dashboards, and complete the real end-to-end verification before publishing live URLs.

## Documentation

- [REST API reference](docs/API_REFERENCE.md)
- [System architecture and database design](docs/ARCHITECTURE.md)
- [Deployment runbook](docs/DEPLOYMENT.md)
- [Project report source / submission draft](docs/PROJECT_REPORT.md)
- [Screenshot capture checklist](docs/SCREENSHOTS.md)
- [Backend development notes](backend/README.md)
- [Frontend development notes](frontend/README.md)

The report source intentionally marks deployment URLs, actual screenshots, group member details and final deployment verification as pending. These must be completed from the real deployed application before exporting the final PDF.

## Quality and security

- JWT-protected routes reload the current account from MongoDB, so deactivated accounts and changed roles are not trusted from stale token claims.
- Passwords are hashed with bcryptjs and excluded from normal query/serialization output.
- Zod validates request bodies, query parameters and resource identifiers.
- Role and ownership policies are enforced in the backend, not only in the UI.
- Helmet, strict origin-based CORS, bounded request bodies and rate limits are configured.
- Issue search treats input as literal text and applies role-based result scoping.
- GitHub Actions installs locked dependencies and runs the backend test suite on pull requests and pushes to `main`.

See [API security and architecture details](docs/ARCHITECTURE.md) and the [API reference](docs/API_REFERENCE.md).

## Project team and submission

This is a two-person group project. Add the confirmed names and student details of both group members in the final report; do not guess or leave placeholder information in the submitted PDF.

- GitHub repository: https://github.com/YunusaBah/CampusFix
- Live frontend URL: **Pending deployment**
- Live API URL: **Pending deployment**
- Final PDF report: **Pending frontend screenshots and deployment verification**
