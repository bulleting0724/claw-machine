import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  createGrabResultExamples,
  createUnityBridgeConfig,
  validateUnityBridgeConfig,
} from "../src/core/engine-export.js";

const configPath = resolve("unity-bridge/claw-arena-config.json");
const examplesPath = resolve("unity-bridge/grab-result-examples.json");

const config = createUnityBridgeConfig();
const validation = validateUnityBridgeConfig(config);

if (!validation.valid) {
  console.error("Unity bridge config validation failed:");
  validation.errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

await mkdir(dirname(configPath), { recursive: true });
await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
await writeFile(examplesPath, `${JSON.stringify(createGrabResultExamples(), null, 2)}\n`, "utf8");

console.log(`Wrote ${configPath}`);
console.log(`Wrote ${examplesPath}`);
