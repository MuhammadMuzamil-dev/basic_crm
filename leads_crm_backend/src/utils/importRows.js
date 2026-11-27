const path = require("path");

const MAX_ROWS = 5000;
const MAX_REPORTED_SKIPS = 100;
const COLUMNS = ["name", "email", "phone", "company", "source", "status"];
const HEADER_ALIASES = {
  "full name": "name", "lead name": "name", "contact name": "name",
  "email address": "email", "e-mail": "email", "mail": "email",
  "phone number": "phone", "mobile": "phone", "mobile number": "phone", "contact number": "phone",
  "company name": "company", "organization": "company", "organisation": "company",
  "lead source": "source", "lead status": "status",
};

const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });
const normalizeHeader = (value) => {
  const name = String(value ?? "").replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s_-]+/g, " ");
  return HEADER_ALIASES[name] || name;
};

function normalizeTable(headers, rows) {
  const normalized = headers.map(normalizeHeader);
  if (!normalized.includes("name")) throw badRequest("Missing required 'name' column. Download the CSV template for supported columns.");
  const indices = COLUMNS.map((field) => normalized.indexOf(field));
  return rows.map((cells, index) => {
    const row = {};
    indices.forEach((col, i) => {
      row[COLUMNS[i]] = col < 0 ? "" : String(cells[col] ?? "").trim();
    });
    return { rowNumber: index + 2, values: row };
  }).filter((entry) => Object.values(entry.values).some(Boolean));
}

async function parseImportFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  if (ext === ".csv") {
    const { parseCSV } = require("./csv");
    const rows = await parseCSV(filePath, MAX_ROWS);
    if (!rows.length) throw badRequest("The CSV has no lead rows");
    const headers = Object.keys(rows[0]);
    return normalizeTable(headers, rows.map((row) => headers.map((header) => row[header])));
  }
  if (![".xlsx", ".xls"].includes(ext)) throw badRequest("Only CSV, XLSX or XLS spreadsheets are supported");

  // A maintained distribution of SheetJS: supports old .xls as well as .xlsx.
  const XLSX = require("@e965/xlsx");
  let book;
  try {
    book = XLSX.readFile(filePath, { sheetRows: MAX_ROWS + 2, cellFormula: false, cellHTML: false, cellDates: false });
  } catch {
    throw badRequest("Could not read this spreadsheet. Check that it is a valid Excel file.");
  }
  if (!book.SheetNames.length) throw badRequest("The workbook contains no sheets");
  // First sheet: predictable import behavior. Explicitly documented in the UI.
  const table = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], {
    header: 1, defval: "", blankrows: false, raw: false,
  });
  if (table.length < 2) throw badRequest("The first worksheet has no lead rows");
  if (table.length - 1 > MAX_ROWS) throw badRequest(`Maximum ${MAX_ROWS} leads per import`);
  return normalizeTable(table[0], table.slice(1));
}

function validateImportRow(values, rowNumber, statuses) {
  const { name, email, phone, company, source } = values;
  const status = (values.status || "new").toLowerCase();
  const limits = { name: 100, email: 150, phone: 30, company: 150, source: 100 };
  if (!name) return { row: rowNumber, reason: "name is required" };
  for (const [key, max] of Object.entries(limits)) {
    if (values[key].length > max) return { row: rowNumber, reason: `${key} exceeds ${max} characters` };
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { row: rowNumber, reason: "invalid email" };
  if (!statuses.includes(status)) return { row: rowNumber, reason: `invalid status: ${values.status}` };
  return { name, email: email.toLowerCase(), phone, company, source, status };
}

// Numeric phone normalization is only used for in-file duplicate detection.
function duplicateKey(row) {
  const email = row.email?.trim().toLowerCase();
  const digits = (row.phone || "").replace(/\D/g, "");
  return [email ? `e:${email}` : null, digits.length >= 7 ? `p:${digits}` : null].filter(Boolean);
}

module.exports = { parseImportFile, validateImportRow, duplicateKey, normalizeTable, MAX_ROWS, MAX_REPORTED_SKIPS };
