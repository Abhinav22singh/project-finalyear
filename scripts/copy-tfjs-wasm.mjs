// Copies the TF.js WASM binaries to public/tfjs-wasm so the WASM fallback
// backend can load them from our own origin (and the service worker can cache
// them for offline use). Runs automatically after `npm install`.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "@tensorflow", "tfjs-backend-wasm", "dist");
const to = join(root, "public", "tfjs-wasm");

if (!existsSync(from)) {
  console.warn("[copy-tfjs-wasm] @tensorflow/tfjs-backend-wasm is not installed; skipping");
  process.exit(0);
}
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from).filter((f) => f.endsWith(".wasm"))) {
  copyFileSync(join(from, file), join(to, file));
}
console.log("[copy-tfjs-wasm] Copied WASM binaries to public/tfjs-wasm");
