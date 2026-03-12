// install-service.cjs — Run once with: node install-service.cjs
// Must run in an elevated (Administrator) terminal.

const path = require("path");
const { Service } = require("node-windows");

const appDir = __dirname;

const svc = new Service({
  name: "LighthouseEncryptionService",
  description:
    "VERACISM — Lighthouse encrypted file upload/decrypt proxy (IPFS/Filecoin)",
  script: path.join(appDir, "app.mjs"),
  nodeOptions: ["--max-old-space-size=512"],
  workingDirectory: appDir,
  // Restart policy
  wait: 3, // seconds between restart attempts
  grow: 0.5, // delay grows 50% each consecutive failure
  maxRestarts: 10, // then stop
  // Environment variables — loaded from .env by dotenv, but PORT is set
  // explicitly so the service manager knows about it.
  env: [
    { name: "NODE_ENV", value: "production" },
    { name: "PORT", value: "4001" },
  ],
});

svc.on("install", () => {
  console.log("Service installed successfully.");
  console.log("Starting service...");
  svc.start();
});

svc.on("start", () => {
  console.log("Service started.");
  console.log("");
  console.log("Verify with:");
  console.log('  sc query "LighthouseEncryptionService"');
  console.log("  curl http://localhost:4001/health");
  console.log("");
  console.log("Logs:");
  console.log(`  App logs  → ${path.join(appDir, "logs")}`);
  console.log(`  Daemon    → ${path.join(appDir, "daemon")}`);
});

svc.on("alreadyinstalled", () => {
  console.log("Service is already installed.");
  console.log("To reinstall, run: node uninstall-service.cjs");
});

svc.on("error", (err) => {
  console.error("Service error:", err);
});

console.log(`Installing service from: ${appDir}`);
svc.install();
