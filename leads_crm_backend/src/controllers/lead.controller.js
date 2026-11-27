const fs = require("fs/promises");
const Lead = require("../models/Lead");
const Activity = require("../models/Activity");
const Task = require("../models/Task");
const { toCSV } = require("../utils/csv");
const { parseImportFile, validateImportRow, duplicateKey, MAX_ROWS, MAX_REPORTED_SKIPS } = require("../utils/importRows");
const {
  leadAccessFilter,
  findAccessibleLead,
  checkAssignmentPayload,
} = require("../utils/access");

const FIELDS = ["name", "email", "phone", "company", "source", "status", "assignedTo"];
const EXPORT_COLUMNS = [...FIELDS, "createdAt"];

const pick = (obj, keys) =>
  keys.reduce((acc, k) => {
    if (obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Combines the user's access rules with the query filters
const buildFilter = (query, user) => {
  const conditions = [];

  const access = leadAccessFilter(user);
  if (Object.keys(access).length) conditions.push(access);

  if (typeof query.status === "string" && query.status) {
    conditions.push({ status: query.status });
  }
  if (typeof query.assignedTo === "string" && query.assignedTo) {
    conditions.push({ assignedTo: query.assignedTo });
  }
  if (typeof query.search === "string" && query.search.trim()) {
    const rx = new RegExp(escapeRegex(query.search.trim()), "i");
    conditions.push({
      $or: [{ name: rx }, { email: rx }, { company: rx }, { phone: rx }],
    });
  }

  return conditions.length ? { $and: conditions } : {};
};

const createLead = async (req, res) => {
  await checkAssignmentPayload(req.body, req.user);

  const lead = await Lead.create({ ...pick(req.body, FIELDS), createdBy: req.user._id });
  res.status(201).json({ lead });
};

const getLeads = async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
  const filter = buildFilter(req.query, req.user);

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Lead.countDocuments(filter),
  ]);

  res.json({ leads, total, page, pages: Math.ceil(total / limit) });
};

const getLead = async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, ...leadAccessFilter(req.user) })
    .populate("assignedTo", "name email")
    .populate("createdBy", "name email");

  if (!lead) {
    res.status(404);
    throw new Error("Lead not found");
  }
  res.json({ lead });
};

const updateLead = async (req, res) => {
  const lead = await findAccessibleLead(req.params.id, req.user);
  await checkAssignmentPayload(req.body, req.user);

  const oldStatus = lead.status;
  lead.set(pick(req.body, FIELDS));
  await lead.save();

  // Keep a history entry whenever the status changes
  if (lead.status !== oldStatus) {
    await Activity.create({
      lead: lead._id,
      type: "status_change",
      content: `Status changed from ${oldStatus} to ${lead.status}`,
      createdBy: req.user._id,
    });
  }

  res.json({ lead });
};

const deleteLead = async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found");
  }

  await Promise.all([
    Activity.deleteMany({ lead: lead._id }),
    Task.deleteMany({ lead: lead._id }),
    lead.deleteOne(),
  ]);

  res.json({ message: "Lead and its activities/tasks deleted" });
};

// CSV / XLSX / XLS import: first sheet, 5,000 rows max. The server parses
// local uploads; the browser never exposes arbitrary filesystem access.
const importLeads = async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("Select a CSV, XLSX or XLS file (form field: file)");
  }

  try {
    // Assignment is optional, but only an admin may provide it.
    await checkAssignmentPayload(req.body, req.user);
    const entries = await parseImportFile(req.file.path, req.file.originalname);
    if (entries.length > MAX_ROWS) {
      res.status(400);
      throw new Error(`Maximum ${MAX_ROWS} leads per file`);
    }
    const valid = [];
    const skipped = [];
    let skippedCount = 0;
    const addSkip = (detail) => {
      skippedCount++;
      if (skipped.length < MAX_REPORTED_SKIPS) skipped.push(detail);
    };
    const seen = new Set();

    for (const { rowNumber, values } of entries) {
      const result = validateImportRow(values, rowNumber, Lead.STATUSES);
      if (result.reason) { addSkip(result); continue; }
      const keys = duplicateKey(result);
      if (keys.some((key) => seen.has(key))) {
        addSkip({ row: rowNumber, reason: "duplicate email or phone within file" });
        continue;
      }
      keys.forEach((key) => seen.add(key));
      valid.push({ ...result, createdBy: req.user._id, assignedTo: req.body.assignedTo || null, rowNumber });
    }

    // Additional feature: skip contacts already in the CRM, to avoid accidental
    // re-imports. Email is stored lowercase; phone uses exact stored text.
    const emails = valid.map((row) => row.email).filter(Boolean);
    const phones = valid.map((row) => row.phone).filter(Boolean);
    const existingKeys = new Set();
    for (let i = 0; i < Math.max(emails.length, phones.length); i += 500) {
      const matches = await Lead.find({ $or: [
        { email: { $in: emails.slice(i, i + 500) } },
        { phone: { $in: phones.slice(i, i + 500) } },
      ] }).select("email phone").lean();
      matches.forEach((item) => duplicateKey(item).forEach((key) => existingKeys.add(key)));
    }

    const toInsert = [];
    for (const row of valid) {
      if (duplicateKey(row).some((key) => existingKeys.has(key))) {
        addSkip({ row: row.rowNumber, reason: "already exists in CRM" });
        continue;
      }
      const { rowNumber, ...lead } = row;
      toInsert.push(lead);
    }
    // Validate all rows before writing. A database connection error is reported
    // instead of pretending that a partially processed import succeeded.
    const inserted = toInsert.length ? await Lead.insertMany(toInsert, { ordered: false }) : [];
    res.status(201).json({
      imported: inserted.length,
      skippedCount,
      skipped,
      totalRows: entries.length,
      message: `Imported ${inserted.length} leads, skipped ${skippedCount}`,
    });
  } finally {
    await fs.unlink(req.file.path).catch(() => {});
  }
};

// Additional feature: downloadable template avoids guessing column names.
const downloadImportTemplate = (req, res) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="leads-import-template.csv"');
  res.send("\uFEFF" + toCSV([
    { name: "Example Contact", email: "example@example.com", phone: "+923001234567", company: "Example Ltd", source: "Website", status: "new" },
  ], ["name", "email", "phone", "company", "source", "status"]));
};

// Exports only the leads the user is allowed to see
const exportLeads = async (req, res) => {
  const leads = await Lead.find(buildFilter(req.query, req.user))
    .populate("assignedTo", "email")
    .sort({ createdAt: -1 })
    .lean();

  const rows = leads.map((l) => ({
    name: l.name,
    email: l.email,
    phone: l.phone,
    company: l.company,
    source: l.source,
    status: l.status,
    assignedTo: l.assignedTo?.email,
    createdAt: l.createdAt,
  }));

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="leads.csv"');
  res.send("\uFEFF" + toCSV(rows, EXPORT_COLUMNS));
};

module.exports = {
  createLead,
  getLeads,
  getLead,
  updateLead,
  deleteLead,
  importLeads,
  downloadImportTemplate,
  exportLeads,
};