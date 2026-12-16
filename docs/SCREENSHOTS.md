# CampusFix — Screenshot and Evidence Checklist

This checklist is for the final university report and presentation. Capture screenshots from the real, completed application. Do not use the Vite starter page, design mockups or another system as evidence of a CampusFix feature.

## Application screenshots

| # | Screenshot | What it should demonstrate | Status |
| --- | --- | --- | --- |
| 1 | Login page | CampusFix branding and login form | Pending frontend |
| 2 | Student registration | Registration fields and validation | Pending frontend |
| 3 | Student dashboard | Own report totals and recent reports | Pending frontend |
| 4 | Submit issue | Title, description, category, location, priority and optional image | Pending frontend |
| 5 | Student issue tracking | Ticket number, current status, history and comments | Pending frontend |
| 6 | Administrator dashboard | Global summaries, category breakdown and workload | Pending frontend |
| 7 | User management | Search, role/status filters and account controls | Pending frontend |
| 8 | Category management | Category list and create/edit/deactivate actions | Pending frontend |
| 9 | Assignment workflow | Selecting maintenance staff and viewing assignment state | Pending frontend |
| 10 | Maintenance dashboard | Assigned work and progress controls | Pending frontend |
| 11 | Issue resolution | Resolution summary and resolved status | Pending frontend |
| 12 | Responsive layout | Key pages at a narrow/mobile viewport | Pending frontend |

## Technical evidence

- [ ] Successful backend test run (currently 168 tests pass locally and in CI).
- [ ] Successful frontend lint and production build after UI implementation.
- [ ] GitHub Actions CI success for the final main commit.
- [ ] Netlify deployment page and live frontend.
- [ ] Render service page and live API health response.
- [ ] MongoDB Atlas database connection evidence without exposing credentials.
- [ ] End-to-end deployed workflow: register/login, create report, administrator assignment, maintenance progress and resolution.

## Capture guidance

1. Use a test/demo account with fictional data.
2. Avoid real student personal information, email addresses, phone numbers and credentials.
3. Do not show JWTs, cookies, environment files, API keys, database URIs or Cloudinary secrets.
4. Capture at readable resolution and crop out unrelated desktop content.
5. Give each image a clear filename, for example `01-login.png`, `02-student-dashboard.png`.
6. Record the date and whether the screenshot is from local testing or the public deployment.
7. Place approved images in `docs/screenshots/` and reference them in the final PDF report.
