import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  createUnityBridgeConfig,
  validateUnityBridgeConfig,
} from "../src/core/engine-export.js";

const configPath = resolve(process.argv[2] ?? "unity-bridge/claw-arena-config.json");
let config;

try {
  config = JSON.parse(await readFile(configPath, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  config = createUnityBridgeConfig();
}

const validation = validateUnityBridgeConfig(config);

if (!validation.valid) {
  console.error("Unity bridge config validation failed:");
  validation.errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log("Unity bridge config valid");
