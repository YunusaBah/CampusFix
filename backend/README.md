# CampusFix Backend

REST API for the CampusFix campus issue reporting and resolution platform.

## Stack
- Node.js and Express 5
- MongoDB Atlas with Mongoose
- JWT authentication and bcrypt password hashing
- Zod request validation
- Node.js built-in test runner

## Local development
1. Copy \`.env.example\` to \`.env\` and configure the required values.
2. Install dependencies with \`npm ci\`.
3. Start the API with \`npm run dev\`.
4. Run automated tests with \`npm test\`.

## API base path
All application endpoints are versioned under \`/api/v1\`.

### Health
- \`GET /health/live\`
- \`GET /health/ready\`

### Authentication
- \`POST /auth/register\`
- \`POST /auth/login\`
- \`GET /auth/me\`

### Issues
- \`POST /issues\`
- \`GET /issues\`
- \`GET /issues/:id\`
- \`PUT /issues/:id\`
- \`DELETE /issues/:id\`
- \`PATCH /issues/:id/assign\`
- \`PATCH /issues/:id/status\`

### User management (administrator only)
- \`GET /users\` — paginated account directory; supports \`page\`, \`limit\`, \`search\`, \`role\`, \`status=active|inactive\`, and \`sort=newest|oldest|name\`.
- \`GET /users/:id\` — retrieve a user account.
- \`PATCH /users/:id\` — update \`name\`, \`phone\`, \`role\`, or \`isActive\`.

Password hashes are never selected for user-directory responses. Administrators cannot change their own role or deactivate themselves, and the final active administrator cannot be demoted or deactivated. Accounts are deactivated rather than hard-deleted so issue ownership and status history remain intact.

## Security notes
- Public registration always creates a student account; role escalation is rejected.
- Authentication reloads the active user from MongoDB on each protected request, so role changes and deactivation take effect on the next request.
- Password hashes are excluded from normal queries and serialized user objects.
- Never commit \`.env\` files or publish credentials.
