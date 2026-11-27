// Pure permission guard used by the API and unit tests.
function requireAdminForAssignment(body, user) {
  if (Object.prototype.hasOwnProperty.call(body, "assignedTo") && user.role !== "admin") {
    const err = new Error("Only admins can assign leads");
    err.statusCode = 403;
    throw err;
  }
}
module.exports = { requireAdminForAssignment };
