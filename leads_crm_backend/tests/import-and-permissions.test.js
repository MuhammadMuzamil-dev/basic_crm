const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeTable, validateImportRow, duplicateKey } = require("../src/utils/importRows");
const { requireAdminForAssignment } = require("../src/utils/assignmentPolicy");
const { authorize } = require("../src/middlewares/role");

const statuses = ["new", "contacted", "qualified", "proposal", "won", "lost"];
const row = (overrides = {}) => ({ name: "Ahmed", email: "AHMED@example.com", phone: "03001234567", company: "ACME", source: "web", status: "new", ...overrides });

test("import supports aliases and BOM in CSV/Excel headers", () => {
  const rows = normalizeTable(["\uFEFFFull Name", "Email Address", "Mobile Number", "Company Name"], [["Ahmed", "a@example.com", "03001234567", "ACME"]]);
  assert.deepEqual(rows, [{ rowNumber: 2, values: { name: "Ahmed", email: "a@example.com", phone: "03001234567", company: "ACME", source: "", status: "" } }]);
});
test("required header is enforced", () => {
  assert.throws(() => normalizeTable(["Email"], [["test@example.com"]]), /Missing required 'name'/);
});
test("import validates and normalizes status, email and limits", () => {
  const value = validateImportRow(row({ status: "WON" }), 2, statuses);
  assert.equal(value.status, "won");
  assert.equal(value.email, "ahmed@example.com");
  assert.equal(validateImportRow(row({ name: "" }), 3, statuses).reason, "name is required");
  assert.equal(validateImportRow(row({ email: "bad-email" }), 4, statuses).reason, "invalid email");
  assert.match(validateImportRow(row({ company: "a".repeat(151) }), 5, statuses).reason, /150/);
  assert.match(validateImportRow(row({ status: "invalid" }), 6, statuses).reason, /invalid status/);
});
test("duplicate keys normalize phone formats and email case", () => {
  assert.deepEqual(duplicateKey(row()), ["e:ahmed@example.com", "p:03001234567"]);
  assert.deepEqual(duplicateKey({ phone: "(0300) 123-4567", email: "" }), ["p:03001234567"]);
});
test("normal user cannot assign even to self or clear assignee", () => {
  for (const assignedTo of ["self-id", "other-id", null, ""]) {
    assert.throws(() => requireAdminForAssignment({ assignedTo }, { role: "user", id: "self-id" }), (error) => error.statusCode === 403);
  }
  assert.doesNotThrow(() => requireAdminForAssignment({ name: "New Name" }, { role: "user" }));
  assert.doesNotThrow(() => requireAdminForAssignment({ assignedTo: "any-id" }, { role: "admin" }));
});
test("delete authorization denies non-admin and permits admins", () => {
  const middleware = authorize("admin");
  let nextCalled = false;
  assert.throws(() => middleware({ user: { role: "user" } }, { status: () => {} }, () => { nextCalled = true; }), /permission/);
  assert.equal(nextCalled, false);
  middleware({ user: { role: "admin" } }, {}, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});
