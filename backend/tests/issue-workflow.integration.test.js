import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { env } from "../src/config/environment.js";
import User from "../src/models/User.js";
import Issue from "../src/models/Issue.js";
import Category from "../src/models/Category.js";

// These adapters replace only persistence. Requests still pass through the real
// Express routes, validators, controllers, services, JWT middleware and policies.
const ids = {
  student: "65f000000000000000000001",
  secondStudent: "65f000000000000000000002",
  admin: "65f000000000000000000003",
  maintenance: "65f000000000000000000004",
  otherMaintenance: "65f000000000000000000005",
  category: "65f000000000000000000010",
  issue: "65f000000000000000000020",
};

const makeUser = (id, name, email, role) => ({
  _id: id,
  id,
  name,
  email,
  role,
  isActive: true,
  phone: null,
  toJSON() {
    return { _id: this._id, name: this.name, email: this.email, role: this.role, isActive: this.isActive, phone: this.phone };
  },
});

const users = new Map([
  [ids.secondStudent, makeUser(ids.secondStudent, "Second Student", "second@example.test", "student")],
  [ids.admin, makeUser(ids.admin, "Campus Administrator", "admin@example.test", "admin")],
  [ids.maintenance, makeUser(ids.maintenance, "Maintenance Officer", "maintenance@example.test", "maintenance")],
  [ids.otherMaintenance, makeUser(ids.otherMaintenance, "Other Officer", "other-maintenance@example.test", "maintenance")],
]);

const issueRecords = new Map();
const category = { _id: ids.category, name: "Electrical", isActive: true };

const originals = {};
const replace = (target, key, value) => {
  originals[`${target.constructor.modelName || target.modelName || "model"}.${key}`] = { target, key, value: target[key] };
  target[key] = value;
};

const signToken = (userId) => jwt.sign({ sub: userId }, env.JWT_SECRET, {
  algorithm: "HS256",
  expiresIn: "5m",
  issuer: "campusfix-api",
  audience: "campusfix-client",
});

const startServer = async () => {
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
};

const closeServer = (server) => new Promise((resolve, reject) => {
  server.close((error) => error ? reject(error) : resolve());
});

let server;
let baseUrl;

before(async () => {
  replace(User, "create", async (input) => {
    const user = makeUser(ids.student, input.name, input.email, "student");
    users.set(ids.student, user);
    return user;
  });

  replace(User, "findOne", async (query) => {
    if (query.email) return [...users.values()].find((user) => user.email === query.email) ?? null;
    if (query._id) {
      const user = users.get(String(query._id));
      return user && user.role === query.role && user.isActive === query.isActive ? user : null;
    }
    return null;
  });

  replace(User, "findById", async (id) => users.get(String(id)) ?? null);
  replace(Category, "findOne", async (query) => query._id === category._id && query.isActive === true ? category : null);

  replace(Issue, "create", async (input) => {
    const issue = {
      _id: ids.issue,
      ticketNumber: "CF-2026-000000000020",
      ...input,
      assignedTo: null,
      assignmentHistory: [],
      statusHistory: input.statusHistory ?? [],
      resolution: null,
      rejection: null,
      image: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      populate() { return this; },
      async save() { this.updatedAt = new Date(); return this; },
      async deleteOne() { issueRecords.delete(this._id); },
    };
    issueRecords.set(issue._id, issue);
    return issue;
  });

  replace(Issue, "findById", (id) => issueRecords.get(String(id)) ?? null);

  ({ server, baseUrl } = await startServer());
});

after(async () => {
  if (server) await closeServer(server);
  for (const entry of Object.values(originals)) entry.target[entry.key] = entry.value;
});

test("HTTP integration: registration, ownership, assignment and issue resolution work together", async () => {
  const registerResponse = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Campus Student",
      email: "campus.student@example.test",
      password: "StrongPass123!",
    }),
  });
  const registration = await registerResponse.json();
  assert.equal(registerResponse.status, 201);
  assert.equal(registration.data.user.role, "student");
  assert.equal(Object.hasOwn(registration.data.user, "password"), false);
  const studentToken = registration.data.accessToken;

  const currentUserResponse = await fetch(`${baseUrl}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const currentUser = await currentUserResponse.json();
  assert.equal(currentUserResponse.status, 200);
  assert.equal(currentUser.data.user.email, "campus.student@example.test");

  const issuePayload = {
    title: "Broken electrical socket",
    description: "The socket beside the main lecture hall entrance is not working.",
    category: ids.category,
    location: "Main Lecture Hall",
    priority: "high",
  };

  const injectedIssueResponse = await fetch(`${baseUrl}/api/v1/issues`, {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...issuePayload, status: "resolved", reportedBy: ids.admin }),
  });
  assert.equal(injectedIssueResponse.status, 422);

  const createResponse = await fetch(`${baseUrl}/api/v1/issues`, {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(issuePayload),
  });
  const created = await createResponse.json();
  assert.equal(createResponse.status, 201);
  assert.equal(created.data.issue.status, "pending");
  assert.equal(String(created.data.issue.reportedBy), ids.student);

  const otherStudentResponse = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}`, {
    headers: { Authorization: `Bearer ${signToken(ids.secondStudent)}` },
  });
  const otherStudentBody = await otherStudentResponse.json();
  assert.equal(otherStudentResponse.status, 403);
  assert.equal(otherStudentBody.code, "FORBIDDEN");

  const adminToken = signToken(ids.admin);
  const assignResponse = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}/assign`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ assignedTo: ids.maintenance, note: "Assigned for electrical inspection" }),
  });
  const assigned = await assignResponse.json();
  assert.equal(assignResponse.status, 200);
  assert.equal(assigned.data.issue.status, "assigned");
  assert.equal(String(assigned.data.issue.assignedTo), ids.maintenance);
  assert.equal(assigned.data.issue.assignmentHistory.length, 1);

  const unassignedStaffResponse = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}`, {
    headers: { Authorization: `Bearer ${signToken(ids.otherMaintenance)}` },
  });
  assert.equal(unassignedStaffResponse.status, 403);

  const maintenanceToken = signToken(ids.maintenance);
  const progressResponse = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${maintenanceToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "in_progress", note: "Inspection started" }),
  });
  assert.equal(progressResponse.status, 200);

  const resolveResponse = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${maintenanceToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "resolved", note: "Socket wiring repaired and tested successfully." }),
  });
  const resolved = await resolveResponse.json();
  assert.equal(resolveResponse.status, 200);
  assert.equal(resolved.data.issue.status, "resolved");
  assert.equal(resolved.data.issue.resolution.summary, "Socket wiring repaired and tested successfully.");
  assert.equal(String(resolved.data.issue.resolution.resolvedBy), ids.maintenance);

  const studentReadResponse = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const studentRead = await studentReadResponse.json();
  assert.equal(studentReadResponse.status, 200);
  assert.equal(studentRead.data.issue.status, "resolved");
});


test("HTTP security regression: unauthenticated and non-privileged workflow actions are rejected", async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}`);
  assert.equal(unauthenticated.status, 401);

  const studentToken = signToken(ids.student);
  const studentAssign = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}/assign`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ assignedTo: ids.maintenance, note: "Attempted privilege escalation" }),
  });
  assert.equal(studentAssign.status, 403);

  const maintenanceToken = signToken(ids.maintenance);
  const maintenanceAssign = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}/assign`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${maintenanceToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ assignedTo: ids.otherMaintenance, note: "Attempted reassignment" }),
  });
  assert.equal(maintenanceAssign.status, 403);

  const studentCreateCategory = await fetch(`${baseUrl}/api/v1/categories`, {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Unauthorized Category" }),
  });
  assert.equal(studentCreateCategory.status, 403);

  const studentCreateStaff = await fetch(`${baseUrl}/api/v1/users/maintenance`, {
    method: "POST",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Injected Staff", email: "injected@example.test", password: "StrongPass123!" }),
  });
  assert.equal(studentCreateStaff.status, 403);
});

test("HTTP workflow regression: resolved issues are immutable to students and terminal to administrators", async () => {
  const studentToken = signToken(ids.student);
  const studentUpdate = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${studentToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Unauthorized change after resolution" }),
  });
  assert.equal(studentUpdate.status, 403);

  const studentDelete = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(studentDelete.status, 403);
  assert.equal(issueRecords.has(ids.issue), true);

  const adminToken = signToken(ids.admin);
  const reopenResolved = await fetch(`${baseUrl}/api/v1/issues/${ids.issue}/status`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "in_progress", note: "Attempted reopening" }),
  });
  const body = await reopenResolved.json();
  assert.equal(reopenResolved.status, 409);
  assert.equal(body.code, "INVALID_STATUS_TRANSITION");
});

test("HTTP validation regression: malformed issue identifiers are rejected before database lookup", async () => {
  const response = await fetch(`${baseUrl}/api/v1/issues/not-an-object-id`, {
    headers: { Authorization: `Bearer ${signToken(ids.admin)}` },
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.code, "INVALID_IDENTIFIER");
});
