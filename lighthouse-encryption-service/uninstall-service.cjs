// uninstall-service.cjs — Run with: node uninstall-service.cjs
// Must run in an elevated (Administrator) terminal.

const path = require("path");
const { Service } = require("node-windows");

const svc = new Service({
  name: "LighthouseEncryptionService",
  script: path.join(__dirname, "app.mjs"),
});

svc.on("uninstall", () => {
  console.log("Service uninstalled successfully.");
  console.log("The service has been removed from Windows Services.");
});

svc.on("stop", () => {
  console.log("Service stopped.");
});

svc.on("error", (err) => {
  console.error("Error:", err);
});

console.log("Stopping and uninstalling service...");
svc.uninstall();
