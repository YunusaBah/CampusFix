# CampusFix — Code Walkthrough and Presentation Guide

> Read this guide alongside the source code. It explains the purpose of each layer, how a request travels through the application, and what to demonstrate. The comments in the source explain important decisions; this document explains how the pieces fit together.

## 1. What the application does

CampusFix is a campus facilities issue reporting and resolution system for the University of The Gambia. A student reports a problem (for example, a damaged classroom fan, leaking tap, broken light or network issue). An administrator reviews the report, assigns it to a maintenance worker, monitors progress and records the outcome. The student can follow the report and communicate through its comments.

### User roles

| Role | Main responsibilities |
|---|---|
| Student | Register, sign in, submit an issue, view and update their own eligible reports, follow status and comment. |
| Administrator | View campus issues, manage categories and accounts, create maintenance accounts, assign work, change workflow status and oversee outcomes. |
| Maintenance | View assigned work, update progress and contribute comments/resolution information. |

Public registration deliberately creates **students only**. A visitor cannot choose their own role. The initial administrator is provisioned through the protected setup script; administrators create maintenance accounts through the admin interface. This prevents someone from registering themselves as an administrator.

## 2. Technology and services used

| Technology / service | Where it is used | Why it was selected / what it makes easier |
|---|---|---|
| MongoDB Atlas | Hosted MongoDB database | Managed cloud database, accessible to the hosted API without maintaining a local database server. |
| Mongoose | Backend models and database access | Defines document schemas, validation, references and query helpers in JavaScript. |
| Node.js | Backend runtime and frontend build tooling | Runs the Express API and the Vite build tools. |
| Express.js | `backend/src` | Defines HTTP routes and middleware for the REST API. |
| React | `frontend/src` | Builds the interface from reusable components and page-level components. |
| React Router | `frontend/src/App.jsx` | Provides client-side routes and protected pages without full-page navigation. |
| Bootstrap 5 | Frontend styling and layout | Provides responsive grid, form controls, buttons, tables and utility classes quickly. |
| Bootstrap Icons | Navigation and action icons | Consistent icons without manually drawing each symbol. |
| React Hook Form + Zod | Frontend forms | Manages form state and validates values before sending requests. Backend validation remains authoritative. |
| Axios | `frontend/src/services/api.js` | Centralises HTTP requests, API base URL and JWT attachment/error handling. |
| JWT + bcryptjs | Backend authentication | JWT proves a signed-in session on API requests; bcrypt hashes passwords so plaintext passwords are not stored. |
| Helmet, CORS, rate limiting | Backend middleware | Adds HTTP security headers, restricts browser origins and slows repeated authentication attempts. |
| Cloudinary (optional) | Issue image upload service | Stores issue photos outside the application server. Configure its three credentials together to enable uploads. It is currently optional and not configured in the deployed service. |
| GitHub | Source repository and CI | Stores the shared source, tracks changes and runs automated checks on pull requests. |
| Render | Backend hosting | Runs the Express/Node API as a web service and restarts it when the main branch is updated. |
| Cloudflare Pages | Frontend hosting | Publishes the React/Vite static build and connects to GitHub for automatic production builds. |
| Netlify | Assignment's requested frontend host | The project initially attempted Netlify, but the Free workspace exhausted its production deployment credits before the deadline. The live frontend was moved to Cloudflare Pages instead. This is a hosting deviation from the brief and should be disclosed to the lecturer; do not describe Cloudflare Pages as Netlify. |

### Live deployment

- Frontend: https://campusfix-utg.pages.dev
- Backend: https://campusfix-api-ng4y.onrender.com
- API health/readiness: https://campusfix-api-ng4y.onrender.com/api/v1/health/ready
- GitHub repository: https://github.com/YunusaBah/CampusFix

Cloudflare Pages is the currently deployed frontend host. Render hosts the backend. MongoDB Atlas hosts the data. The browser never connects directly to MongoDB; it sends HTTPS requests to the Express API, and the API talks to Atlas.

## 3. Architecture — how a request travels

The main data path is:

1. A person interacts with a React page in the browser.
2. The page calls a frontend service such as `issueService.js`.
3. The service uses the shared Axios instance in `api.js`.
4. Axios sends an HTTP request to the Render API. If a JWT exists, the request interceptor adds it as a Bearer token.
5. Express receives the request and matches a route in `backend/src/routes`.
6. Middleware checks authentication, role permissions, request shape and parameters.
7. The route calls a controller. The controller translates HTTP input into a service call.
8. The service contains the business rules and uses a Mongoose model to read or write MongoDB Atlas.
9. The controller returns a consistent JSON response. Errors are passed to the central error middleware.
10. React updates the page and shows a success/error toast.

### Why controllers and services are separate

- **Route:** declares the URL, HTTP method and middleware chain.
- **Middleware:** performs cross-cutting checks such as JWT verification, role checks and validation.
- **Controller:** handles request/response details (params, body, status code).
- **Service:** contains the actual business operation and rules.
- **Model:** defines how data is stored and validated in MongoDB.

This separation makes it easier to test business rules without starting the whole web server and prevents route files from becoming large blocks of application logic.

## 4. Repository map — where to find things

### Root
- `README.md`: project introduction, setup and quick reference.
- `render.yaml`: Render Blueprint configuration for the API.
- `netlify.toml`: earlier Netlify configuration retained as deployment history/reference; it does not mean the current frontend is hosted on Netlify.
- `.github/workflows/`: automated backend and frontend CI checks.
- `docs/`: API reference, architecture, deployment, report draft, QA and this walkthrough.

### Backend (`backend/src`)
- `server.js`: application entry point. Loads configuration, connects to MongoDB, creates the HTTP server and handles graceful shutdown.
- `app.js`: builds the Express application, registers security middleware and mounts API routes.
- `config/environment.js`: reads and validates environment variables at startup.
- `config/database.js`: creates the MongoDB connection.
- `models/User.js`: user schema, role and password hashing behaviour.
- `models/Issue.js`: issue data, status, priority, category, owner and assignment fields.
- `models/Category.js`: issue category definitions.
- `models/Comment.js`: discussion messages linked to an issue and author.
- `routes/`: REST endpoint definitions grouped by resource.
- `controllers/`: HTTP request/response handlers.
- `services/`: business rules, database operations and integrations.
- `validators/`: Zod schemas that define accepted request fields and constraints.
- `middleware/authMiddleware.js`: verifies the JWT and identifies the current user.
- `middleware/authorizeRoles.js`: rejects users whose role is not allowed.
- `middleware/validateRequest.js`, `validateQuery.js`, `validateParams.js`: validate body, query string and route parameters.
- `middleware/errorMiddleware.js`: converts known and unexpected errors into a consistent API response.
- `utils/`: shared error, response, password and server-shutdown helpers.
- `scripts/createInitialAdmin.js`: controlled initial administrator provisioning; never expose setup credentials in source control.
- `tests/`: automated checks for authentication, validation, API security, roles, models, services and issue workflows.

### Frontend (`frontend/src`)
- `main.jsx`: imports Bootstrap styles and mounts React into the HTML root.
- `App.jsx`: route map and global providers.
- `App.css`, `index.css`, `MobileExperience.css`: layout, base styles, responsive behaviour and theme palettes.
- `components/`: shared layouts, authentication layout, protected-route guard and reusable page styling.
- `context/AuthContext.jsx`: login, registration, logout, user state and token restoration.
- `context/ThemeContext.jsx`: dark/light appearance preference and persistence.
- `pages/`: complete screens (login, register, dashboard, issues, issue details, user and category management).
- `services/api.js`: shared Axios configuration.
- `services/*Service.js`: resource-specific API calls.

## 5. Database model overview

MongoDB stores related records as collections of documents. Mongoose models describe the shape and validation rules of those documents.

- **User:** name, email, password hash, phone, role and active state.
- **Category:** name and descriptive/visual metadata used to classify reports.
- **Issue:** ticket number, title, description, location, category, priority, status, student/creator and optional assigned maintenance user, plus workflow timestamps and resolution details.
- **Comment:** message, issue reference and author reference.

ObjectId references connect related records. For example, an issue references the student who submitted it and may reference the maintenance user assigned to it. The API checks access before returning or changing records; knowing an ObjectId is not permission to access the record.

## 6. Authentication and authorization

1. A student submits the registration form.
2. The backend Zod schema accepts only allowed fields. Unknown fields such as `role` are rejected.
3. The service checks for an existing email and creates the user with role `student`.
4. The User model hashes the password with bcrypt before it is stored.
5. Login compares the submitted password with the stored hash and issues a signed JWT.
6. The frontend stores the access token in browser local storage and uses it for subsequent API calls.
7. The authentication middleware verifies the token and loads the current user.
8. Role middleware checks whether the user may perform the requested operation.

Frontend route guards improve the user experience, but they are not the security boundary. The backend repeats authorization checks because browser code can be modified by a user.

## 7. Main real-world workflows

### Student workflow
1. Open Register and create a student account.
2. Sign in.
3. Open Report and submit title, description, category, location, priority and optional image (if image hosting is configured).
4. Open My reports to search/filter the submitted issues.
5. Open an issue to read status, comments and updates.
6. Edit or comment where the current status and ownership rules permit.

### Administrator workflow
1. Sign in with the provisioned administrator account.
2. Review dashboard statistics and all issues.
3. Manage issue categories.
4. Open Users and create a maintenance account.
5. Open an issue and assign it to a maintenance worker.
6. Monitor status and resolution, and manage accounts when necessary.

### Maintenance workflow
1. Sign in with the account created by an administrator.
2. Open My work / Assigned work.
3. Open an assigned issue.
4. Update progress and add relevant comments or resolution details.
5. The administrator and student can follow the updated issue state.

## 8. REST API concepts

The API uses resource-oriented URLs and HTTP verbs:

- `GET` reads a collection or one record.
- `POST` creates a resource or performs a defined action.
- `PATCH` changes selected fields or a workflow state.
- `DELETE` removes a resource where deletion is allowed.

The detailed endpoint list and request examples are in `docs/API_REFERENCE.md`. The common prefix is `/api/v1`. The frontend's `VITE_API_URL` value includes that prefix.

## 9. Build history — step by step

The work was developed in small components so each layer could be checked before the next was added.

1. **Plan the problem and roles:** define the student, administrator and maintenance responsibilities and map the issue lifecycle.
2. **Create repository structure:** keep `frontend` and `backend` in one GitHub repository, plus docs and CI.
3. **Set up backend foundation:** configure Node/Express, environment validation, MongoDB connection, health checks and central errors.
4. **Design data models:** create User, Issue, Category and Comment schemas with validation and references.
5. **Implement authentication:** bcrypt password hashing, JWT login, student-only public registration and role checks.
6. **Implement issue CRUD:** create, list, details, update and delete with ownership and status rules.
7. **Implement administration:** category and user management, maintenance account creation and assignment.
8. **Implement workflow:** comments, status changes, resolution/rejection and role-specific dashboards.
9. **Add validation and security:** validate body/query/params, rate limit authentication, restrict CORS and set security headers.
10. **Add automated tests:** test services, models, middleware, validation and API workflows.
11. **Build React foundation:** install dependencies, set up routes, auth context, API client and protected pages.
12. **Build user screens:** dashboards, issue reporting, issue lists/details, admin user/category pages and maintenance work views.
13. **Improve mobile UX:** replace mobile sidebar with role-specific fixed bottom navigation, set touch target sizes and prevent iOS input zoom by using 16px form text.
14. **Add appearance controls:** light/dark theme context stores the user's choice in local storage and applies CSS theme variables.
15. **Deploy database and API:** create Atlas database user, configure Render environment variables, deploy Express and verify readiness.
16. **Deploy frontend:** connect Cloudflare Pages to the GitHub repository, set root directory to `frontend`, build command to `npm run build`, output folder to `dist`, and configure `VITE_API_URL`.
17. **Test end-to-end:** register a student, create a report, sign in as admin, create maintenance staff, assign work, update progress and confirm the student sees the changes.
18. **Prepare presentation:** use the walkthrough, architecture diagram, API reference, QA checklist and live URLs to explain the implementation.

## 10. Hosting and configuration explained

### MongoDB Atlas
- Create a database user with access only to the CampusFix database.
- Configure network access so the Render service can reach the cluster. The current setup used a broad IP allow rule because Render's free service does not provide a simple fixed outbound IP. This increases exposure; use the narrowest supported network rule and strong database credentials, and review it before production use.
- Copy the connection URI into Render as `MONGODB_URI`. Never put it in GitHub or frontend variables.

### Render (backend)
- Root directory: `backend`.
- Build command: `npm ci`.
- Start command: `npm start`.
- Health check: `/api/v1/health/ready`.
- Environment variables include `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV` and `CLIENT_URL`.
- `JWT_SECRET` must be a long random secret. Keep all secrets in Render's environment settings.
- Free instances may sleep when idle; the first request after inactivity can be slower (cold start).

### Cloudflare Pages (frontend)
- GitHub repository: `YunusaBah/CampusFix`.
- Production branch: `main`.
- Root directory: `frontend`.
- Build command: `npm run build`.
- Build output: `dist`.
- Environment variable: `VITE_API_URL=https://campusfix-api-ng4y.onrender.com/api/v1`.
- The variable is public build configuration, not a secret. Never put database credentials or JWT signing secrets in a `VITE_*` variable.
- Pages rebuilds when relevant changes are pushed to the production branch.

### Why Cloudflare Pages instead of Netlify
The assignment sheet names Netlify. The Netlify Free workspace had exhausted its production deployment credits (and remaining operational credits could keep existing sites online but could not create another production deployment). To keep the application online before the deadline, the frontend was deployed to Cloudflare Pages, which supports Git-connected static React/Vite sites. This is a practical workaround, **not exact compliance with the named Netlify requirement**. Explain this clearly to the lecturer and ask whether Cloudflare Pages is accepted. If the lecturer requires Netlify strictly, redeploy the same `frontend/dist` build to Netlify when production deployment credits are available.

## 11. Problems encountered and how they were addressed

| Problem | Cause / explanation | Resolution or current status |
|---|---|---|
| Public registration and role security | Letting visitors choose a role would let someone self-register as admin or maintenance. | Registration schema is strict and backend always creates the public registrant as a student. |
| Maintenance account creation rejected | The UI included a role field even though the maintenance endpoint intentionally accepts only identity/contact/password fields. | Frontend now sends only supported fields; backend assigns the maintenance role. |
| Frontend requests blocked by CORS | Cloudflare Pages can use preview/deployment hostnames in addition to the stable project hostname. | Backend allowlist was extended to the project hostname and its deployment subdomains, while unrelated origins remain rejected. |
| Netlify could not publish a new version | Free workspace production deploy credits were exhausted. | Cloudflare Pages was used to keep the app deployable; disclose the hosting change for marking. |
| Render free service may respond slowly | Free web services can sleep while idle. | Readiness health check is configured; allow for a cold start during a live demo and open the app/API before presenting. |
| Image uploads may not work in production | Cloudinary is optional and its credentials are not configured in Render. | Core issue workflows work without image hosting; configure Cloudinary credentials together before demonstrating image upload. |
| Database network rule is broad | Render free outbound IP is not fixed in the current configuration. | Use strong unique Atlas credentials and review network access; narrow the rule if a supported fixed-egress option becomes available. |
| Mobile input caused browser zoom | iOS Safari zooms when focused form controls use text smaller than 16px. | Responsive styles set input/select/textarea text to 16px and ensure touch-friendly control heights. |
| Mobile navigation occupied too much screen | Desktop sidebar did not suit narrow screens. | Desktop sidebar is hidden on phones; role-specific fixed bottom navigation is used. |

## 12. Dark mode and responsive design

The theme toggle is in the top-right area of the signed-in workspace (sun/moon icon). It switches between light and dark palettes. `ThemeContext.jsx` stores the selected mode under `campusfix_theme` and writes `data-theme` on the document root. CSS selectors use that attribute to change surfaces, text, form fields, tables and navigation. Refreshing the page should preserve the selected theme.

On phone screens, the sidebar is hidden and a fixed bottom bar shows only the current role's destinations. The content includes bottom safe-area spacing so the navigation does not cover the last controls. Inputs use 16px text to prevent iOS focus zoom.

## 13. Testing and demonstration checklist

Before presenting, verify the following on the deployed site:

- [ ] Open the frontend and confirm the login screen loads.
- [ ] Sign in as administrator and show the dashboard.
- [ ] Switch light → dark → light, then refresh and confirm the chosen mode persists.
- [ ] Create a maintenance account.
- [ ] Create or select an issue and assign it to maintenance.
- [ ] Sign out; sign in as maintenance and update assigned work.
- [ ] Sign out; register a new student and sign in.
- [ ] Submit a student issue and show its ticket/details.
- [ ] Show issue status and comments.
- [ ] Open the same pages on a phone-width screen and confirm bottom navigation.
- [ ] Open the API readiness endpoint.
- [ ] Have a backup internet connection and allow time for Render cold start.

Do not claim a test passed until you have personally completed it in the live environment. The repository also contains automated backend tests and frontend lint/build checks; CI status is visible in the GitHub Actions tab.

## 14. Suggested presentation order

1. Introduce the campus problem and why a central reporting system is useful.
2. Explain the three roles and demonstrate one workflow from report to assignment to resolution.
3. Show the React frontend and explain components, pages, context and API services.
4. Show the Express backend and explain routes → middleware → controllers → services → Mongoose models.
5. Explain JWT, bcrypt and backend role authorization.
6. Show the MongoDB collections and explain the references between users, issues, categories and comments.
7. Explain the hosting arrangement: Cloudflare Pages frontend, Render API and MongoDB Atlas database. Mention the Netlify-credit issue and hosting deviation honestly.
8. Show mobile navigation and the light/dark theme.
9. Close with testing, known limitations and possible future improvements.

## 15. Questions to practise

**Why use MongoDB?** The application stores flexible documents such as issue reports and comments. Mongoose adds schema rules and references.

**Why hash passwords?** A database leak should not reveal users' original passwords. bcrypt stores a one-way password hash and verifies submitted passwords against it.

**What is JWT?** A signed token the frontend sends with protected API requests. The backend verifies the signature and expiration before accepting the request.

**Why are roles checked on the backend?** Frontend restrictions can be bypassed. The API must independently enforce permissions.

**What is REST?** A resource-oriented API style using HTTP methods such as GET, POST, PATCH and DELETE.

**Why use services?** Business rules stay separate from HTTP request handling, which improves reuse and testing.

**What is CORS?** A browser security mechanism that controls which website origins may read API responses.

**What is a deployment environment variable?** Runtime/build configuration kept outside source code. Secrets belong only in backend hosting settings, never in frontend build variables.

**What is the difference between frontend and backend hosting?** Cloudflare Pages serves the built React files; Render runs the Node/Express API that handles business logic and database access.

**Why is Cloudflare used instead of Netlify?** Netlify's production deployment credits were exhausted before the deadline. Cloudflare Pages was used as the alternative static host, subject to lecturer acceptance.

## 16. Limitations and future improvements

- Configure Cloudinary if issue photo uploads are required for the live demonstration.
- Review Atlas network allowlisting and backups for a production environment.
- Confirm Cloudflare Pages is accepted in place of the assignment's named Netlify host.
- Add email notifications and richer audit history in a later iteration.
- Add automated browser-level tests for mobile layouts and the complete three-role workflow.
- Consider a refresh-token/session strategy and stronger token storage controls before handling sensitive production data.


## 17. Reading and explaining source code

Every source file belongs to a layer. Start with its imports, then identify its exported function/class and follow the data it receives.

- **Routes** declare the HTTP method, URL, middleware and controller. They do not own the business rules.
- **Middleware** runs before a controller. Authentication verifies the JWT; authorization checks the user's role; validators reject malformed or unexpected input.
- **Controllers** read route parameters/body/query values, call a service, and return an HTTP response.
- **Services** perform the business operation and enforce workflow rules before using a model.
- **Models** define document fields, types, defaults, validation, indexes and references.
- **React pages** manage screen-level state, load data, respond to user events and render JSX.
- **Components** are reusable pieces of UI such as navigation, layout or a protected route.
- **Context modules** share application-wide state such as the signed-in user or selected theme.
- **Frontend services** group Axios calls by resource so pages do not build URLs manually.
- **CSS files** style components and provide responsive and theme-specific appearance.
- **Tests** describe expected behaviour and protect it from regressions.

For a “what happens when I click this?” question, trace the button's `onClick` or form's `onSubmit` → page handler → frontend service → API route → middleware → controller → service → model → JSON response → React state update.

## 18. Important environment variables

| Variable | Host | Purpose |
|---|---|---|
| `MONGODB_URI` | Render | Private MongoDB Atlas connection string. |
| `JWT_SECRET` | Render | Secret used to sign and verify access tokens. |
| `JWT_EXPIRES_IN` | Render | Access-token lifetime. |
| `NODE_ENV` | Render | Enables production configuration. |
| `CLIENT_URL` | Render | Configured frontend origin for CORS. |
| `PORT` | Render | Port supplied by the hosting platform. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Render | Optional image storage integration; all three must be set together. |
| `VITE_API_URL` | Cloudflare Pages | Public API base URL compiled into the browser build. |

Only public configuration such as `VITE_API_URL` belongs in the frontend. Never place the database URI, JWT secret or Cloudinary secret in a `VITE_*` variable.

## 19. Final interface notes

The signed-in top bar contains the moon/sun theme button. The selected theme is stored in browser local storage and survives refresh on that browser. Mobile users see role-specific bottom navigation; desktop users retain the sidebar. Inputs remain clearly labelled and use accessible validation, but long explanatory paragraphs have been removed from working pages. Input surfaces are lightly transparent in light mode and use a matching dark surface in dark mode.

## 20. Source-comment convention

Short purpose comments are placed around important application boundaries and non-obvious decisions. Comments explain **why** a check exists or **what responsibility** a module owns; they intentionally do not repeat every obvious JavaScript statement. Use this guide as the file-by-file map, then follow the actual function calls in the source when preparing to present.
