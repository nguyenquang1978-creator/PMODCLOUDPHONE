const express = require("express");
const multer = require("multer");
const { execFile } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const app = express();
const PORT = Number(process.env.PORT || 3001);
const ACCESS_TOKEN = process.env.ACCESS_TOKEN || "";
const uploadsDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const devices = {
  phone1: process.env.PHONE1_ID || "emulator-5554",
  phone2: process.env.PHONE2_ID || "emulator-5556"
};

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

function requireToken(req, res, next) {
  // Local-only development is allowed without a token.
  // Any non-local deployment must set ACCESS_TOKEN and use HTTPS.
  const remote = req.socket.remoteAddress || "";
  const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(remote);
  if (!ACCESS_TOKEN && local) return next();
  if (!ACCESS_TOKEN) return res.status(503).json({ error: "Server is not configured with ACCESS_TOKEN." });
  if (req.get("authorization") !== `Bearer ${ACCESS_TOKEN}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

function runAdb(args, timeout = 30000) {
  return new Promise((resolve, reject) => {
    execFile("adb", args, { timeout, windowsHide: true, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(new Error((stderr || err.message || "ADB command failed").trim()));
      resolve(stdout.trim());
    });
  });
}

const validPhone = phone => Object.prototype.hasOwnProperty.call(devices, phone);

app.get("/api/health", (req, res) => res.json({ ok: true, service: "my-cloud-phone" }));

app.get("/api/devices", requireToken, async (req, res) => {
  try {
    const output = await runAdb(["devices"]);
    const onlineSerials = output.split(/\r?\n/)
      .filter(line => /\tdevice$/.test(line))
      .map(line => line.split("\t")[0]);
    res.json(Object.fromEntries(Object.entries(devices).map(([key, serial]) =>
      [key, { serial, status: onlineSerials.includes(serial) ? "online" : "offline" }]
    )));
  } catch (error) {
    res.status(503).json({ error: "Cannot reach ADB. Install Android Platform Tools and check `adb devices`.", detail: error.message });
  }
});

const commandMap = {
  HOME: ["shell", "input", "keyevent", "KEYCODE_HOME"],
  BACK: ["shell", "input", "keyevent", "KEYCODE_BACK"],
  RECENT: ["shell", "input", "keyevent", "KEYCODE_APP_SWITCH"],
  VOLUME_UP: ["shell", "input", "keyevent", "KEYCODE_VOLUME_UP"],
  VOLUME_DOWN: ["shell", "input", "keyevent", "KEYCODE_VOLUME_DOWN"],
  MUTE: ["shell", "input", "keyevent", "KEYCODE_VOLUME_MUTE"],
  SETTINGS: ["shell", "am", "start", "-a", "android.settings.SETTINGS"]
};

app.post("/api/command", requireToken, async (req, res) => {
  const { phone, action } = req.body || {};
  if (!validPhone(phone) || !commandMap[action]) {
    return res.status(400).json({ error: "Invalid device or command." });
  }
  try {
    await runAdb(["-s", devices[phone], ...commandMap[action]]);
    res.json({ ok: true });
  } catch (error) {
    res.status(503).json({ error: "Command failed. Is the Android device online?", detail: error.message });
  }
});

const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: 150 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const extOk = path.extname(file.originalname).toLowerCase() === ".apk";
    cb(extOk ? null : new Error("Only .apk files are accepted."), extOk);
  }
});

app.post("/api/install", requireToken, upload.single("apk"), async (req, res) => {
  const phone = req.body.phone;
  if (!validPhone(phone)) {
    if (req.file) fs.rm(req.file.path, { force: true }, () => {});
    return res.status(400).json({ error: "Select a valid Android device." });
  }
  if (!req.file) return res.status(400).json({ error: "Choose an APK file first." });

  try {
    await runAdb(["-s", devices[phone], "install", "-r", req.file.path], 180000);
    res.json({ ok: true, message: "APK installed. Check the Android home screen." });
  } catch (error) {
    res.status(503).json({ error: "APK installation failed. Check device compatibility and available storage.", detail: error.message });
  } finally {
    fs.rm(req.file.path, { force: true }, () => {});
  }
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: err.message });
  if (err) return res.status(400).json({ error: err.message || "Request failed." });
  next();
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`My Cloud Phone dashboard: http://127.0.0.1:${PORT}`);
  console.log("Bound to localhost for safety. Do not expose ADB or this server publicly.");
});