# CampusFix Frontend

This directory contains the React 19 + Vite frontend workspace for CampusFix.

> **Development status:** The current `src/App.jsx` is still the default Vite starter screen. CampusFix pages, authentication flow, protected routes, dashboards, issue forms and API integration have not yet been implemented. This README describes the planned setup, not completed UI functionality.

## Planned frontend stack

- React 19 and Vite
- React Router for page navigation
- Bootstrap 5 and Bootstrap Icons for responsive UI
- Axios for API requests
- React Hook Form and Zod for forms and validation
- React Hot Toast for user feedback
- Recharts for dashboard visualizations

## Requirements

- Node.js 24
- npm
- Running CampusFix backend API

## Local setup

```powershell
npm ci
Copy-Item .env.example .env
```

Set the public API base URL in `.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Run the Vite development server:

```powershell
npm run dev
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Build frontend assets for production |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |

## Planned page groups

- Public: login and student registration.
- Student: dashboard, create issue, my reports, issue details and comments.
- Administrator: dashboard, all issues, issue review/assignment, users and categories.
- Maintenance: assigned work, issue details/comments, progress and resolution.

Backend authorization remains authoritative. Hiding a page or button in React is not a substitute for the API's authentication, role and ownership checks.

## API integration

Use `VITE_API_URL` as the API base URL. Only public values may use the `VITE_` prefix because Vite embeds them into browser-delivered assets. Never place MongoDB credentials, JWT signing secrets or Cloudinary API secrets in this directory or in frontend environment variables.
