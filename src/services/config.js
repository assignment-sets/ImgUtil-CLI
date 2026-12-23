import fs from "fs";
import path from "path";
import os from "os";

const DEFAULT_CONFIG = {
  defaultTags: [],
  autoCopy: true,
  autoOpen: false,
};

/**
 * Resolves the img configuration directory dynamically.
 * Priority: IMG_CONFIG_DIR > APPDATA (win32) > XDG_CONFIG_HOME > ~/.config.
 * @returns {string}
 */
export function getConfigDir() {
  const override = process.env.IMG_CONFIG_DIR?.trim();
  if (override) {
    return override;
  }
  if (process.platform === "win32") {
    return path.join(
      process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
      "img"
    );
  }
  return path.join(
    process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"),
    "img"
  );
}

/**
 * Resolves the path to config.json inside the configuration directory.
 * @returns {string}
 */
export function getConfigFilePath() {
  return path.join(getConfigDir(), "config.json");
}

/**
 * Ensures the config directory exists with owner-only permissions.
 */
export function ensureConfigDir() {
  const configDir = getConfigDir();
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true, mode: 0o700 });
  }
}

/**
 * Reads user preferences from config.json.
 * @returns {typeof DEFAULT_CONFIG}
 */
export function getConfig() {
  try {
    const configFile = getConfigFilePath();
    if (fs.existsSync(configFile)) {
      const content = fs.readFileSync(configFile, "utf-8");
      const parsed = JSON.parse(content);
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch {
    // If corrupted or unreadable, return default
  }
  return { ...DEFAULT_CONFIG };
}

/**
 * Saves updated preferences to config.json.
 * @param {Partial<typeof DEFAULT_CONFIG>} updates
 */
export function setConfig(updates) {
  ensureConfigDir();
  const current = getConfig();
  const next = { ...current, ...updates };
  fs.writeFileSync(getConfigFilePath(), JSON.stringify(next, null, 2), {
    mode: 0o600,
  });
  return next;
}

/**
 * Sets a specific config key.
 * @param {keyof typeof DEFAULT_CONFIG} key
 * @param {any} value
 */
export function setConfigKey(key, value) {
  return setConfig({ [key]: value });
}

/**
 * Resets config to default.
 */
export function resetConfig() {
  ensureConfigDir();
  fs.writeFileSync(getConfigFilePath(), JSON.stringify(DEFAULT_CONFIG, null, 2), {
    mode: 0o600,
  });
  return DEFAULT_CONFIG;
}
