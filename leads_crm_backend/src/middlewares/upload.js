const multer = require("multer");
const path = require("path");

const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (![".csv", ".xlsx", ".xls"].includes(path.extname(file.originalname).toLowerCase())) {
      const err = new Error("Only .csv, .xlsx and .xls files are allowed");
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

module.exports = upload;