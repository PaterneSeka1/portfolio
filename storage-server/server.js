import express from "express";
import multer from "multer";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 8787;
const STORAGE_TOKEN = process.env.STORAGE_TOKEN;
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "uploads");
// Private files (drafts' screenshots): never served statically, read with the token only.
const PRIVATE_DIR = process.env.PRIVATE_DIR || path.join(__dirname, "private");
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "application/pdf"];
const MAX_SIZE = 5 * 1024 * 1024;

if (!STORAGE_TOKEN) {
  console.error("STORAGE_TOKEN n'est pas défini — le service refusera toutes les écritures.");
}

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_DIR, { recursive: true });

const isPrivate = (req) => req.query.visibility === "private";
const SAFE_NAME = /^[A-Za-z0-9-]+\.(png|jpg|jpeg|webp|svg|pdf)$/;

const app = express();

function requireToken(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  const valid =
    STORAGE_TOKEN &&
    token &&
    token.length === STORAGE_TOKEN.length &&
    crypto.timingSafeEqual(Buffer.from(token), Buffer.from(STORAGE_TOKEN));
  if (!valid) {
    return res.status(401).json({ error: "Non autorisé." });
  }
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new Error("Type de fichier non autorisé."));
    }
    cb(null, true);
  },
});

app.get("/health", (req, res) => {
  // `capabilities` lets the app refuse a private upload on a server that would store it publicly.
  res.json({ status: "ok", capabilities: { privateUploads: true, files: true }, version: 2 });
});

app.post("/upload", requireToken, (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: "Aucun fichier fourni." });

    const ext = (path.extname(req.file.originalname) || "").toLowerCase().replace(/[^a-z.]/g, "");
    const filename = `${crypto.randomUUID()}${ext}`;
    if (isPrivate(req)) {
      fs.writeFileSync(path.join(PRIVATE_DIR, filename), req.file.buffer);
      return res.json({ filename, visibility: "private", type: req.file.mimetype, size: req.file.size });
    }
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), req.file.buffer);

    res.json({
      url: `${PUBLIC_BASE_URL}/uploads/${filename}`,
      filename,
      visibility: "public",
      type: req.file.mimetype,
      size: req.file.size,
    });
  });
});

app.delete("/upload/:filename", requireToken, (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(isPrivate(req) ? PRIVATE_DIR : UPLOAD_DIR, filename);
  fs.rm(filePath, { force: true }, (err) => {
    if (err) return res.status(500).json({ error: "Suppression impossible." });
    res.json({ success: true });
  });
});

// Inventory for the admin's orphan cleanup (names, sizes, dates only).
function listDir(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && SAFE_NAME.test(entry.name))
    .slice(0, 5000)
    .map((entry) => {
      const stat = fs.statSync(path.join(dir, entry.name));
      return { name: entry.name, size: stat.size, mtime: stat.mtime.toISOString() };
    });
}

app.get("/files", requireToken, (req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json({ public: listDir(UPLOAD_DIR), private: listDir(PRIVATE_DIR) });
});

// Private files: token required, never cached by intermediaries.
app.get("/private/:filename", requireToken, (req, res) => {
  const filename = path.basename(req.params.filename);
  if (!SAFE_NAME.test(filename)) return res.status(400).json({ error: "Nom de fichier invalide." });
  res.set("Cache-Control", "private, no-store");
  res.set("X-Content-Type-Options", "nosniff");
  res.sendFile(path.join(PRIVATE_DIR, filename), (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: "Introuvable." });
  });
});

app.use(
  "/uploads",
  // An uploaded SVG opened directly must not run scripts.
  (req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Content-Security-Policy", "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox");
    next();
  },
  express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true })
);

app.listen(PORT, () => {
  console.log(`Storage server listening on port ${PORT}`);
});
