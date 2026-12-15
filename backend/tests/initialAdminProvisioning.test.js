import test from "node:test";
import assert from "node:assert/strict";
import {
  INITIAL_ADMIN_EMAIL,
  createInitialAdminProvisioningService,
} from "../src/services/initialAdminProvisioningService.js";

const createFakeModel = ({ existingAccount = null, activeAdmins = 0 } = {}) => {
  const saved = [];
  class FakeUser {
    constructor(fields) {
      Object.assign(this, fields);
    }
    async save() {
      saved.push(this);
      return this;
    }
  }
  FakeUser.findOne = async (query) => {
    assert.deepEqual(query, { email: INITIAL_ADMIN_EMAIL });
    return existingAccount;
  };
  FakeUser.countDocuments = async (query) => {
    assert.deepEqual(query, { role: "admin", isActive: true });
    return activeAdmins;
  };
  return { model: FakeUser, saved };
};

test("provisions the fixed initial admin identity with the admin role", async () => {
  const { model, saved } = createFakeModel();
  const service = createInitialAdminProvisioningService({ userModel: model });

  const administrator = await service.provision({
    name: "  CampusFix Administrator  ",
    password: "a-long-test-password",
  });

  assert.equal(saved.length, 1);
  assert.equal(administrator.name, "CampusFix Administrator");
  assert.equal(administrator.email, INITIAL_ADMIN_EMAIL);
  assert.equal(administrator.role, "admin");
  assert.equal(administrator.isActive, true);
  assert.equal(administrator.password, "a-long-test-password");
});

test("refuses to adopt or modify an account already using the bootstrap email", async () => {
  const { model, saved } = createFakeModel({ existingAccount: { role: "student" } });
  const service = createInitialAdminProvisioningService({ userModel: model });

  await assert.rejects(
    service.provision({ name: "CampusFix Administrator", password: "a-long-test-password" }),
    { code: "INITIAL_ADMIN_ALREADY_EXISTS", statusCode: 409 },
  );
  assert.equal(saved.length, 0);
});

test("refuses bootstrap when an active administrator already exists", async () => {
  const { model, saved } = createFakeModel({ activeAdmins: 1 });
  const service = createInitialAdminProvisioningService({ userModel: model });

  await assert.rejects(
    service.provision({ name: "CampusFix Administrator", password: "a-long-test-password" }),
    { code: "ADMIN_ALREADY_PROVISIONED", statusCode: 409 },
  );
  assert.equal(saved.length, 0);
});

test("rejects invalid names and passwords before querying or writing", async () => {
  const { model, saved } = createFakeModel();
  const service = createInitialAdminProvisioningService({ userModel: model });

  await assert.rejects(
    service.provision({ name: "A", password: "a-long-test-password" }),
    { code: "INVALID_ADMIN_NAME" },
  );
  await assert.rejects(
    service.provision({ name: "CampusFix Administrator", password: "short" }),
    { code: "INVALID_ADMIN_PASSWORD" },
  );
  await assert.rejects(
    service.provision({ name: "CampusFix Administrator", password: "😀".repeat(19) }),
    { code: "INVALID_ADMIN_PASSWORD" },
  );
  assert.equal(saved.length, 0);
});
