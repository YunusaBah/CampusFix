import test from "node:test";
import assert from "node:assert/strict";
import { createUserManagementService } from "../src/services/userManagementService.js";
const id = "507f1f77bcf86cd799439011";
const otherId = "507f1f77bcf86cd799439012";
const chain = (value) => ({ select(){return this;}, sort(){return this;}, skip(){return this;}, limit(){return Promise.resolve(value);} });

test("lists users with escaped filters, safe fields, sorting and pagination", async () => {
  const calls = [];
  const userModel = { find(query){calls.push(query);return chain([{_id:id,name:"Student"}]);}, countDocuments:async()=>1 };
  const service = createUserManagementService({ userModel });
  const result = await service.list({page:1,limit:10,role:"student",status:"active",search:"a+b",sort:"name"});
  assert.deepEqual(calls[0], { role:"student", isActive:true, $or:[
    {name:{$regex:"a\\+b",$options:"i"}}, {email:{$regex:"a\\+b",$options:"i"}}
  ]});
  assert.equal(result.pagination.total,1);
  assert.equal(result.pagination.totalPages,1);
});

test("creates a maintenance account with a fixed role and active state", async () => {
  let payload;
  const created = { _id: id, name: "Staff", email: "staff@example.com", role: "maintenance", isActive: true };
  const userModel = {
    findOne: async () => null,
    create: async (value) => { payload = value; return created; },
  };
  const service = createUserManagementService({ userModel });
  const result = await service.createMaintenance({ name: "Staff", email: "STAFF@example.com", password: "SecurePass123" });
  assert.equal(payload.email, "staff@example.com");
  assert.equal(payload.role, "maintenance");
  assert.equal(payload.isActive, true);
  assert.equal(payload.password, "SecurePass123");
  assert.equal(result.role, "maintenance");
});

test("rejects duplicate maintenance account email before creating an account", async () => {
  const userModel = { findOne: async () => ({ _id: id }), create: async () => assert.fail("must not create") };
  const service = createUserManagementService({ userModel });
  await assert.rejects(
    service.createMaintenance({ name: "Staff", email: "staff@example.com", password: "SecurePass123" }),
    (error) => error.statusCode === 409 && error.code === "EMAIL_ALREADY_REGISTERED",
  );
});

test("rejects malformed user identifiers before database access", async () => {
  const service = createUserManagementService({userModel:{}});
  await assert.rejects(service.getById("invalid"), e=>e.statusCode===400 && e.code==="INVALID_IDENTIFIER");
});
test("returns not found for a missing account", async () => {
  const service = createUserManagementService({userModel:{findById:()=>({select:async()=>null})}});
  await assert.rejects(service.getById(id), e=>e.statusCode===404 && e.code==="USER_NOT_FOUND");
});
test("prevents administrators from changing their own role or deactivating themselves", async () => {
  const target={_id:id,role:"admin",isActive:true,save:async()=>{}};
  const service=createUserManagementService({userModel:{findById:async()=>target,countDocuments:async()=>2}});
  await assert.rejects(service.update(id,{role:"student"},{_id:id}),e=>e.code==="SELF_ACCOUNT_CHANGE");
  await assert.rejects(service.update(id,{isActive:false},{_id:id}),e=>e.code==="SELF_ACCOUNT_CHANGE");
});
test("prevents demotion or deactivation of the last active administrator", async () => {
  const target={_id:id,role:"admin",isActive:true,save:async()=>{}};
  const service=createUserManagementService({userModel:{findById:async()=>target,countDocuments:async()=>1}});
  await assert.rejects(service.update(id,{isActive:false},{_id:otherId}),e=>e.statusCode===409 && e.code==="LAST_ACTIVE_ADMIN");
  await assert.rejects(service.update(id,{role:"maintenance"},{_id:otherId}),e=>e.code==="LAST_ACTIVE_ADMIN");
});
test("updates only validated editable fields", async () => {
  const target={_id:id,name:"Old Name",email:"user@example.com",phone:null,role:"student",isActive:true,saved:false,async save(){this.saved=true;}};
  const service=createUserManagementService({userModel:{findById:async()=>target}});
  const updated=await service.update(id,{name:"New Name",role:"maintenance"},{_id:otherId});
  assert.equal(updated.name,"New Name");
  assert.equal(updated.role,"maintenance");
  assert.equal(updated.email,"user@example.com");
  assert.equal(updated.saved,true);
});
