# CampusFix Frontend

React 19 + Vite application for the University of The Gambia CampusFix platform.

## Current functionality

- Responsive registration and login pages.
- JWT-backed session persistence and restoration.
- Protected application routes.
- Role-aware application navigation for students, administrators and maintenance staff.
- Student, administrator and maintenance dashboards powered by the authenticated `GET /api/v1/dashboard` endpoint.
- Loading, retry, error and empty states for dashboard data.
- Bootstrap 5 and Bootstrap Icons responsive styling.

## Requirements

- Node.js 24
- npm
- CampusFix backend API

## Local setup

```powershell
npm ci
Copy-Item .env.example .env
```

Set the public API base URL in `.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Start the frontend:

```powershell
npm run dev
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Build production assets |
| `npm run preview` | Preview the production build locally |

## Dashboard API integration

The frontend calls `GET /api/v1/dashboard`. The backend derives the data scope from the authenticated JWT account. The client does not send a user ID or role to select dashboard data.

- Students see their own issue totals, status/priority counts and recent reports.
- Administrators see campus-wide issue statistics, priority/category breakdowns and maintenance staffing summary.
- Maintenance staff see their assigned workload and recent assigned issues.

The backend remains authoritative for authentication, authorization and issue visibility. Client-side route guards are only a user-interface convenience.

## Environment and deployment

Set `VITE_API_URL` to the deployed API base URL ending in `/api/v1` when deploying to Netlify. Vite exposes `VITE_` values in browser assets; never put MongoDB credentials, JWT signing secrets or Cloudinary API secrets in frontend environment variables.

The repository-root `netlify.toml` configures the frontend build and SPA fallback.
