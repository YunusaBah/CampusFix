import test from "node:test";
import assert from "node:assert/strict";
import {
  createMaintenanceUserSchema,
  updateManagedUserSchema,
  userParamsSchema,
  userQuerySchema,
} from "../src/validators/userValidator.js";

test("maintenance account creation accepts valid account details and normalizes email", () => {
  const result = createMaintenanceUserSchema.parse({
    name: "Maintenance Officer",
    email: "STAFF@UTG.EDU.GM",
    password: "SecurePass123",
  });
  assert.equal(result.email, "staff@utg.edu.gm");
});
test("maintenance account creation rejects short passwords and passwords over bcrypt byte limit", () => {
  assert.equal(createMaintenanceUserSchema.safeParse({ name: "Staff User", email: "staff@example.com", password: "short" }).success, false);
  assert.equal(createMaintenanceUserSchema.safeParse({ name: "Staff User", email: "staff@example.com", password: "é".repeat(37) }).success, false);
});
test("maintenance account creation rejects role, status and identity injection", () => {
  const base = { name: "Staff User", email: "staff@example.com", password: "SecurePass123" };
  for (const extra of [{ role: "admin" }, { isActive: false }, { _id: "507f1f77bcf86cd799439011" }])
    assert.equal(createMaintenanceUserSchema.safeParse({ ...base, ...extra }).success, false);
});
test("user update accepts only allow-listed account fields", () => {
  assert.equal(updateManagedUserSchema.safeParse({ name: "Updated Name", phone: "+220 1234567", role: "maintenance", isActive: false }).success, true);
});
test("user update rejects privilege and identity injection", () => {
  for (const payload of [{ email: "attacker@example.com" }, { password: "NewPassword123" }, { _id: "507f1f77bcf86cd799439011" }, { isAdmin: true }, {}])
    assert.equal(updateManagedUserSchema.safeParse(payload).success, false);
});
test("user update rejects invalid roles and status types", () => {
  assert.equal(updateManagedUserSchema.safeParse({ role: "superadmin" }).success, false);
  assert.equal(updateManagedUserSchema.safeParse({ isActive: "false" }).success, false);
});
test("user query applies safe pagination defaults and limits", () => {
  const parsed = userQuerySchema.parse({});
  assert.equal(parsed.page, 1); assert.equal(parsed.limit, 20); assert.equal(parsed.sort, "newest");
  assert.equal(userQuerySchema.safeParse({ limit: 101 }).success, false);
  assert.equal(userQuerySchema.safeParse({ status: "all" }).success, false);
});
test("user identifiers must be MongoDB ObjectIds", () => {
  assert.equal(userParamsSchema.safeParse({ id: "507f1f77bcf86cd799439011" }).success, true);
  assert.equal(userParamsSchema.safeParse({ id: "not-an-id" }).success, false);
});
