# CampusFix Quality Assurance Checklist

This checklist separates automated checks from manual acceptance testing. Passing automated tests does not replace a browser-based review or a live deployment smoke test.

## Automated checks

Run from the repository root:

```powershell
cd backend
npm ci
npm test

cd ..\frontend
npm ci
npm run lint
npm run build
```

The backend HTTP integration suite starts the real Express application on an ephemeral local port. It exercises routing, request validation, controllers, services, JWT authentication, role checks and workflow rules while replacing persistence adapters with in-memory test doubles. It does not require MongoDB Atlas or Cloudinary and does not claim to test those external services.

## Core workflow acceptance

- [ ] Register a student account; confirm the response contains no password or password hash.
- [ ] Sign in and refresh the application; confirm the session is restored only after the current account is validated.
- [ ] Submit an issue with a valid active category and confirm it receives a ticket number and starts in `pending`.
- [ ] Confirm a student can list, open, update and delete only their own pending reports.
- [ ] Confirm a student cannot view or alter another student's report.
- [ ] Sign in as administrator; review the issue queue and confirm search, filters and pagination work.
- [ ] Create a maintenance account through the administrator interface.
- [ ] Assign an issue to an active maintenance account and verify assignment history and workload.
- [ ] Sign in as the assigned maintenance user; confirm only assigned work is visible.
- [ ] Move an assigned issue to `in_progress`, add a comment, and resolve it with a meaningful resolution summary.
- [ ] Return to the reporting student's account; confirm the final status, resolution summary, comments and status history are visible.
- [ ] Confirm resolved and rejected issues cannot be reopened through ordinary workflow actions.

## Authorization and security acceptance

- [ ] Unauthenticated API requests to protected resources return `401`.
- [ ] Student requests to administrator-only user/category/assignment operations return `403`.
- [ ] Maintenance users cannot assign or reassign issues.
- [ ] Requests attempting to inject privileged fields such as role, reporter, status or active state are rejected or safely ignored according to the endpoint contract.
- [ ] Deactivating an account prevents its existing access token from authorizing subsequent protected requests.
- [ ] Invalid MongoDB identifiers return a controlled `400` response.
- [ ] Oversized JSON payloads are rejected with a controlled response.
- [ ] Browser requests from an unapproved origin are rejected by CORS.
- [ ] Image uploads accept only supported image formats and enforce the configured size limit; verify with real Cloudinary credentials only in a controlled test environment.
- [ ] Confirm no secrets, access tokens, passwords or stack traces are exposed in browser-visible errors or production logs.

## Responsive and accessibility review

Test the login, registration, dashboards, issue list, issue form, issue detail, user management and category management at desktop, tablet and narrow mobile widths.

- [ ] No horizontal page overflow at narrow widths.
- [ ] Navigation remains usable and the main action is reachable on mobile.
- [ ] Form labels, validation messages and required-field indicators are understandable.
- [ ] Keyboard focus is visible and controls can be reached without a mouse.
- [ ] Loading, empty, success and error states are understandable.
- [ ] Text and status badges remain readable without relying on color alone.

## Live deployment smoke test

After deployment, repeat the core workflow using the public frontend and deployed API. Check the public API liveness and readiness endpoints, registration/login, role-specific navigation, issue creation, image upload, comments, assignment and resolution. Use dedicated test accounts and remove test data only through the application's supported administrative workflow.

Record the date, environment, browser/device, test account role, result and any defect found. Do not mark a test as passed unless it was actually performed.
