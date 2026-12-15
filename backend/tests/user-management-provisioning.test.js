import test from "node:test";
import assert from "node:assert/strict";
import { createUserManagementService } from "../src/services/userManagementService.js";

test("creates maintenance accounts with a fixed role and returns a safe user projection", async () => {
  let created;
  const id = "507f1f77bcf86cd799439011";
  const userModel = {
    create: async (input) => { created = input; return { _id: id }; },
    findById: () => ({ select: async () => ({ _id: id, name: created.name, email: created.email, role: created.role, isActive: created.isActive }) }),
  };
  const service = createUserManagementService({ userModel });
  const user = await service.createMaintenance({
    name: "Maintenance Staff", email: "staff@utg.edu.gm", password: "StrongPass123", phone: "+220 1234567",
  });
  assert.equal(created.role, "maintenance");
  assert.equal(created.isActive, true);
  assert.equal(created.password, "StrongPass123");
  assert.equal(user.role, "maintenance");
  assert.equal(user.password, undefined);
});
