# CampusFix — Internet and Web Programming II Project Report

> **Working report source.** This Markdown document is the editable report draft for the University of The Gambia project. Replace every bracketed placeholder, add real application screenshots and verified deployment URLs, and export the completed report to PDF only after the frontend and deployment have been completed. Do not submit this draft with placeholders.

## Title page

**THE UNIVERSITY OF THE GAMBIA**  
**School of Information Technology and Communication**  
**Department of Computer Science**

**Course:** Internet and Web Programming II  
**Project:** CampusFix — Campus Issue Reporting and Resolution System

**Group members:**
1. [Full name and student ID of member 1]
2. [Full name and student ID of member 2]

**Lecturer:** [Lecturer's name]  
**Submission date:** [Final submission date]

## 1. Project overview

CampusFix is a web-based campus issue reporting and resolution platform designed for the University of The Gambia. It is intended to provide a structured channel through which students can report problems affecting campus facilities and services, while administrators can review reports and assign work to maintenance staff. Maintenance staff can update the progress of assigned work and record the outcome.

Each report receives a unique ticket number so that its progress can be tracked. The system uses role-based access control to ensure that students, administrators and maintenance staff can perform only the operations permitted to their roles.

## 2. Problem statement

Campus-related maintenance problems need a clear reporting and follow-up process. When reports are made through informal or disconnected communication channels, it can be difficult to maintain a consistent record of the problem, identify who is responsible for follow-up, communicate progress, and confirm how the issue was resolved.

CampusFix is being developed to address this problem through a centralized reporting and tracking workflow. The final report should describe the problem based on the group's actual requirements and observations; do not claim that a formal campus survey was conducted unless one was actually completed.

## 3. Project objectives

- Provide students with a structured way to report campus issues.
- Categorize reports and record their campus location and priority.
- Give administrators tools to review reports and assign maintenance work.
- Allow maintenance staff to update the status of assigned issues.
- Retain status, assignment, resolution and rejection history.
- Provide role-specific dashboards and issue conversations.
- Protect user accounts and restrict data access according to roles.
- Deploy the finished application online using the required hosting platforms.

## 4. Main features

### Authentication and authorization
- Student registration and login using JWT.
- Password hashing with bcryptjs.
- Three roles: student, administrator and maintenance staff.
- Protected API routes and backend role/ownership checks.
- Public registration cannot create privileged accounts.

### Issue reporting and management
- Create, view, update and delete issues according to role and workflow rules.
- Categories, campus location, priority and unique ticket number.
- Status workflow from pending through review and assignment to resolution, or rejection.
- Assignment and status audit histories.
- Search, filters, date ranges, sorting and pagination.

### User and category administration
- Administrator user directory with search and filters.
- Account activation/deactivation and controlled role management.
- Category creation, editing and deactivation.

### Communication and dashboards
- Issue-specific comments with author and issue access rules.
- Student, administrator and maintenance dashboards.
- Aggregated counts and recent activity scoped to the signed-in account's role.

### Issue images
- Optional issue image uploads through Cloudinary.
- File type and size validation.
- Server-side Cloudinary credentials.

## 5. Technologies used

| Technology | Purpose |
| --- | --- |
| MongoDB Atlas | Online document database |
| Mongoose | MongoDB object modelling, schemas and validation |
| Node.js | Backend JavaScript runtime |
| Express.js | REST API framework |
| React | Frontend user interface |
| Vite | Frontend development and build tooling |
| JWT | Authentication tokens |
| bcryptjs | Password hashing |
| Zod | Request validation |
| Bootstrap | Responsive interface styling |
| Axios | Frontend HTTP requests |
| Cloudinary | Issue image storage |
| Netlify | Planned frontend hosting |
| Render | Planned backend hosting |
| GitHub Actions | Automated backend test workflow |

The final report should list only the technologies actually used in the submitted application. Remove or revise any planned technology that is not used in the final implementation.

## 6. System architecture

The application uses a client-server architecture. The React frontend sends HTTP requests to a versioned Express REST API. The API authenticates users, validates input, applies role and ownership policies, and delegates business operations to service modules. Mongoose models read and write application records in MongoDB Atlas. Cloudinary is used for issue image assets.

The backend is organized into routes, middleware, validators, controllers, services, models, configuration and shared utilities. See [ARCHITECTURE.md](ARCHITECTURE.md) for the architecture diagram, data relationships, workflow and security design.

## 7. Database design

The main collections are:

- **Users:** account identity, password hash, role and activation state.
- **Issues:** ticket information, category, reporter, assignee, priority, status, image reference and audit records.
- **Categories:** issue classification, display information, active state and creator.
- **Comments:** issue conversation messages and their authors.

Relationships:
- One User can report many Issues; each Issue has one reporter.
- One User with the maintenance role can be assigned many Issues; each Issue has at most one current assignee.
- One Category can classify many Issues; each Issue references one Category.
- One Issue can contain many Comments; each Comment belongs to one Issue.
- One User can write many Comments; each Comment has one author.

Status and assignment histories, resolution and rejection details are embedded in the Issue document.

Insert the final ER diagram or database relationship diagram here if required by the lecturer: **[Add exported ERD image]**.

## 8. API endpoint summary

The API base path is `/api/v1`. Main route groups:

| Group | Example endpoints |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Issues | `POST /issues`, `GET /issues`, `GET /issues/:id`, `PUT /issues/:id`, `DELETE /issues/:id` |
| Assignment/workflow | `PATCH /issues/:id/assign`, `PATCH /issues/:id/status` |
| Categories | `GET /categories`, `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id` |
| Comments | `GET/POST /issues/:issueId/comments`, `PATCH/DELETE /comments/:id` |
| User administration | `GET /users`, `GET /users/:id`, `PATCH /users/:id` |
| Dashboard | `GET /dashboard` |
| Health | `GET /health/live`, `GET /health/ready` |

See [API_REFERENCE.md](API_REFERENCE.md) for methods, request examples, role requirements, query parameters and response conventions.

## 9. Testing and quality assurance

The backend uses Node.js' built-in test runner. The current repository test suite contains 168 passing tests, including validation, password security, authentication, authorization, issue lifecycle rules, category and user management, comments, dashboards, image-provider behaviour, API security and an HTTP-level issue workflow integration test.

**Final verification evidence to insert before submission:**
- [Add date and screenshot of final local test output.]
- [Add GitHub Actions successful workflow screenshot or URL.]
- [Add frontend lint/build output after frontend completion.]
- [Add end-to-end test evidence from the deployed application.]

Do not describe a test or live-provider check as completed unless it was actually executed.

## 10. Challenges and solutions

Complete this section from the group's actual development experience. Potential topics that may be included only if they reflect real work performed:

- Preventing users from changing issue ownership or workflow status through request payload manipulation.
- Ensuring that role changes and account deactivation take effect even when a previously issued JWT still exists.
- Maintaining a reliable assignment history when work is reassigned or returned for review.
- Preventing unsafe image uploads by checking both file type declarations and file signatures.
- Preserving issue privacy while supporting search, filtering, dashboards and pagination.
- Testing route, middleware and service interactions without changing production database records.

For each challenge, explain the observed problem, the actual solution implemented, and how the solution was verified.

## 11. Deployment

**Complete this section after Component 17.**

- Frontend hosting platform: Netlify
- Live frontend URL: [Insert verified URL]
- Backend hosting platform: Render
- Live API URL: [Insert verified URL]
- Database: MongoDB Atlas
- Image storage: Cloudinary (if enabled in production)
- Date deployment was verified: [Insert date]

Add evidence that the deployed frontend can communicate with the deployed API and that the API can connect to the production database. Test registration/login and the principal issue workflow against the deployed system using non-sensitive demo accounts.

## 12. Screenshots of major pages

Insert genuine screenshots captured from the completed application. At minimum, include:
1. Landing page or login page.
2. Student registration page.
3. Student dashboard.
4. New issue report form.
5. Issue list and issue detail/status tracking.
6. Administrator dashboard.
7. User management and category management.
8. Issue assignment interface.
9. Maintenance dashboard and issue progress/resolution interface.
10. Responsive/mobile view.

Use the checklist in [SCREENSHOTS.md](SCREENSHOTS.md). Do not use mockups or template screenshots as proof of implemented functionality.

## 13. Conclusion

CampusFix is intended to improve the organization and traceability of campus issue reporting by bringing reports, assignments, progress updates and outcomes into one role-based web application. The final conclusion should be updated after the complete frontend has been implemented, the system has been deployed and the group has evaluated the end-to-end application.

## 14. Future improvements

Possible future improvements, subject to time and scope, include email notifications, richer reporting analytics, issue escalation rules, maintenance scheduling, audit export and integration with official campus services.
