# CampusFix — Deployment Preparation and Runbook

## 1. Deployment status

This component prepares the repository for the required hosting platforms. It does **not** mean that CampusFix is already deployed or ready for public use.

- Frontend target: Netlify.
- Backend target: Render.
- Database: MongoDB Atlas.
- Optional issue-image provider: Cloudinary.
- The React application is still the Vite starter screen. Complete and test the actual frontend before presenting the public site as a finished application.

The repository now includes a Netlify build configuration and a Render Blueprint. Review the values below before creating production services.

## 2. Netlify frontend

The root `netlify.toml` configures:

| Setting | Value |
| --- | --- |
| Base directory | `frontend` |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` (relative to the base directory) |
| Node.js | `24.15.0` |
| SPA fallback | All application routes serve `/index.html` |

### Netlify setup

1. Push the merged repository to GitHub.
2. In Netlify, choose **Add new site → Import an existing project** and select `YunusaBah/CampusFix`.
3. Allow Netlify to read the repository and use the checked-in `netlify.toml` settings. Confirm the base directory is `frontend`, build command is `npm ci && npm run build`, and publish directory is `dist`.
4. Add the environment variable `VITE_API_URL` with the complete public API base URL, ending in `/api/v1`. Example format: `https://<your-render-service>.onrender.com/api/v1`. Replace the example with the actual Render URL.
5. Trigger a deploy and inspect the build log. Do not mark it successful until the production build finishes.
6. After the site receives its final Netlify domain, copy its **origin only** (scheme + hostname, no path or trailing slash) for Render's `CLIENT_URL`.

Only public browser configuration may use the `VITE_` prefix. Vite embeds these values in the JavaScript delivered to every visitor. Never add `MONGODB_URI`, `JWT_SECRET`, Cloudinary API secrets, or other private credentials to Netlify frontend variables.

## 3. Render backend

The root `render.yaml` defines one Node web service:

| Setting | Value |
| --- | --- |
| Service name | `campusfix-api` |
| Runtime | Node.js |
| Plan | Free (subject to Render's current limits and availability) |
| Root directory | `backend` |
| Build command | `npm ci` |
| Start command | `npm start` |
| Health check | `/api/v1/health/ready` |
| Node.js | `24.15.0` |

### Render setup

1. In Render, choose **New → Blueprint** and connect the `YunusaBah/CampusFix` repository.
2. Review the service detected from `render.yaml`; confirm its root directory is `backend`.
3. Set the required environment values when prompted:
   - `MONGODB_URI`: the production MongoDB Atlas connection string.
   - `JWT_SECRET`: a newly generated, high-entropy secret. The Blueprint requests a generated value; retain it in Render and never paste it into source control or chat.
   - `CLIENT_URL`: the exact Netlify site origin, for example `https://<your-site>.netlify.app`.
   - `NODE_ENV`, `NODE_VERSION`, and `JWT_EXPIRES_IN` are declared by the Blueprint.
4. If issue image uploads are enabled in production, configure all three Cloudinary values together: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. If image storage is not being enabled yet, leave all three unset. The backend rejects partial Cloudinary configuration.
5. Create the service and monitor the build and deploy logs.
6. When Render assigns the service URL, test:
   - `https://<render-service>.onrender.com/api/v1/health/live`
   - `https://<render-service>.onrender.com/api/v1/health/ready`

The readiness endpoint must return HTTP 200 and report the database as connected. A successful liveness response alone does not prove that MongoDB is available.

### Environment variable ownership

| Variable | Where it belongs | Secret? |
| --- | --- | --- |
| `NODE_ENV` | Render | No |
| `NODE_VERSION` | Render / Netlify build | No |
| `PORT` | Supplied by Render at runtime | No |
| `MONGODB_URI` | Render only | **Yes** |
| `JWT_SECRET` | Render only | **Yes** |
| `JWT_EXPIRES_IN` | Render | No |
| `CLIENT_URL` | Render | No |
| `CLOUDINARY_CLOUD_NAME` | Render only | No |
| `CLOUDINARY_API_KEY` | Render only | Treat as private |
| `CLOUDINARY_API_SECRET` | Render only | **Yes** |
| `VITE_API_URL` | Netlify build environment | No; public URL |

Do not set a fixed `PORT` in Render. The application already reads the hosting platform's injected `PORT`.

## 4. MongoDB Atlas production access

1. Use the intended CampusFix Atlas project and production database.
2. Create or verify a dedicated database user for the application. Grant only the database permissions required by CampusFix; do not use the Atlas account owner credentials in the application.
3. Keep the connection string only in Render's `MONGODB_URI` environment variable.
4. Configure Atlas Network Access to permit the Render service to connect. Prefer a narrow allowlist of stable Render outbound IP addresses where the selected Render plan and service provide them.
5. If the selected Render plan does not provide stable outbound addresses, assess the trade-off before using a broad allowlist such as `0.0.0.0/0`. That rule allows connection attempts from any internet address; it is not a secure default. If temporarily required for a free-tier test, use a dedicated least-privilege database user, a strong unique password, and monitor access. Revisit and narrow the rule before treating the deployment as production-hardened.
6. Verify the Render readiness endpoint after the Atlas network and credentials are configured.

Do not copy database credentials into screenshots, issue descriptions, GitHub files, or the project report.

## 5. CORS and frontend/API connection

The backend allows only the exact origin in `CLIENT_URL`. Configure it to match the deployed Netlify origin exactly:

- Correct: `https://campusfix-example.netlify.app`
- Incorrect: `https://campusfix-example.netlify.app/`
- Incorrect: `https://campusfix-example.netlify.app/login`

If a Netlify custom domain is added later, update Render's `CLIENT_URL` to that exact origin and redeploy/restart the backend. The backend intentionally does not accept arbitrary origins.

Set Netlify's `VITE_API_URL` to the Render API base URL, including `/api/v1`. Because Vite variables are embedded at build time, trigger a new Netlify build after changing this value.

## 6. Deployment verification checklist

Do not call deployment complete until each applicable item is checked with real output:

- [ ] Netlify production build succeeds.
- [ ] Netlify site opens over HTTPS.
- [ ] Direct navigation and browser refresh work on nested React routes.
- [ ] Netlify `VITE_API_URL` points to the actual Render API.
- [ ] Render build and start succeed.
- [ ] Render liveness endpoint returns HTTP 200.
- [ ] Render readiness endpoint returns HTTP 200 and reports MongoDB connected.
- [ ] An unapproved browser origin is rejected by CORS.
- [ ] Student registration and login work against production using a dedicated demo account.
- [ ] Authenticated `/auth/me` works and invalid credentials are rejected.
- [ ] Student can create and view their own issue.
- [ ] Administrator can review and assign an issue to maintenance staff.
- [ ] Assigned maintenance staff can update progress and resolve the issue.
- [ ] Role and ownership restrictions are verified against the deployed API.
- [ ] Image upload/removal is tested only if Cloudinary is configured.
- [ ] Logs contain no secrets, tokens, passwords or database connection strings.
- [ ] Production demo data is fictional and contains no real student personal information.

Use a separate test/demo account and non-sensitive data. Do not expose JWTs or session credentials in browser screenshots or presentation recordings.

## 7. Operational considerations

- Render free services may sleep or have resource/availability limits. Check the current platform limits before the presentation and allow time for a cold start.
- The backend's current rate limiter uses process-local memory. It is suitable only for the present single-instance setup; configure a shared rate-limit store before horizontal scaling.
- Keep production secrets in the hosting provider's environment settings. Rotate any secret that is accidentally exposed.
- Use Render logs and the readiness endpoint to diagnose startup/database failures.
- Keep Atlas backups and recovery arrangements appropriate for the data's importance.
- Never use the production database for automated destructive tests.

## 8. Final report updates

After the real deployment has been completed, update `docs/PROJECT_REPORT.md` with:

- Verified Netlify frontend URL.
- Verified Render API URL.
- Actual deployment date.
- Real screenshots of the finished frontend.
- Evidence of the deployed registration/login and issue workflow.
- Actual deployment problems and the solutions used.

Only then export the final report to PDF. The URLs in the report must be tested and publicly accessible; do not use example URLs from this runbook.
