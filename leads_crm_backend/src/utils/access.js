const Lead = require("../models/Lead");
const User = require("../models/User");
const { requireAdminForAssignment } = require("./assignmentPolicy");

const httpError = (status, message) => {
  const err = new Error(message);
  err.statusCode = status;
  return err;
};

// Mongo filter for the leads this user is allowed to see (admins: everything)
const leadAccessFilter = (user) =>
  user.role === "admin"
    ? {}
    : { $or: [{ createdBy: user._id }, { assignedTo: user._id }] };

// Returns the lead if the user can access it, otherwise throws 404
const findAccessibleLead = async (id, user) => {
  if (typeof id !== "string") throw httpError(400, "Invalid lead id");

  const lead = await Lead.findOne({ _id: id, ...leadAccessFilter(user) });
  if (!lead) throw httpError(404, "Lead not found");
  return lead;
};

// Only admins can choose or change a lead assignee. This must be enforced by
// the API, not only by disabling a frontend dropdown.
const assertCanAssign = async (assignedTo, user) => {
  if (user.role !== "admin") throw httpError(403, "Only admins can assign leads");
  if (assignedTo === null || assignedTo === "") return;
  if (typeof assignedTo !== "string") throw httpError(400, "Invalid assignee id");
  if (!(await User.exists({ _id: assignedTo, isApproved: { $ne: false } }))) {
    throw httpError(404, "Assigned user not found or not approved yet");
  }
};

const checkAssignmentPayload = async (body, user) => {
  requireAdminForAssignment(body, user);
  if (Object.prototype.hasOwnProperty.call(body, "assignedTo")) {
    await assertCanAssign(body.assignedTo, user);
  }
};

module.exports = { leadAccessFilter, findAccessibleLead, assertCanAssign, checkAssignmentPayload };
