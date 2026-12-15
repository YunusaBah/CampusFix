import test from "node:test";
import assert from "node:assert/strict";
import { createMaintenanceUserSchema, updateManagedUserSchema, userParamsSchema, userQuerySchema } from "../src/validators/userValidator.js";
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

test("maintenance account creation requires valid identity and a bcrypt-compatible password", () => {
  const valid = { name: "Maintenance Staff", email: "STAFF@UTG.EDU.GM", password: "StrongPass123", phone: "+220 1234567" };
  const parsed = createMaintenanceUserSchema.safeParse(valid);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.email, "staff@utg.edu.gm");
  for (const payload of [
    { ...valid, password: "short" },
    { ...valid, password: "a".repeat(73) },
    { ...valid, role: "admin" },
    { ...valid, isActive: false },
    { ...valid, extra: true },
  ]) assert.equal(createMaintenanceUserSchema.safeParse(payload).success, false);
});
