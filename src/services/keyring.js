import fs from "fs";
import path from "path";
import { getConfigDir, ensureConfigDir } from "./config.js";

/**
 * Trims a string value and returns null if missing or empty.
 * @param {unknown} value
 * @returns {string|null}
 */
function trimNonEmpty(value) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Resolves the path to credentials.json inside the img config directory.
 * @returns {string}
 */
export function getCredentialsPath() {
  return path.join(getConfigDir(), "credentials.json");
}

/**
 * Safely reads and parses credentials.json.
 * Never throws on missing file, corrupt JSON, or non-object JSON.
 * @returns {{ publicKey: string|null, privateKey: string|null, urlEndpoint: string|null }}
 */
function readCredentialsFile() {
  try {
    const content = fs.readFileSync(getCredentialsPath(), "utf-8");
    const parsed = JSON.parse(content);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { publicKey: null, privateKey: null, urlEndpoint: null };
    }
    return {
      publicKey: trimNonEmpty(parsed.publicKey),
      privateKey: trimNonEmpty(parsed.privateKey),
      urlEndpoint: trimNonEmpty(parsed.urlEndpoint),
    };
  } catch {
    return { publicKey: null, privateKey: null, urlEndpoint: null };
  }
}

/**
 * Retrieves ImageKit credentials from environment variables or credentials.json.
 * Priority: environment variables > credentials.json > none.
 * @returns {{ publicKey: string|null, privateKey: string|null, urlEndpoint: string|null, source: "env"|"file"|"none" }}
 */
export function getCredentials() {
  const envPublic =
    trimNonEmpty(process.env.IMAGEKIT_PUBLIC_KEY) ||
    trimNonEmpty(process.env.IMG_PUBLIC_KEY);
  const envPrivate =
    trimNonEmpty(process.env.IMAGEKIT_PRIVATE_KEY) ||
    trimNonEmpty(process.env.IMG_PRIVATE_KEY);
  const envEndpoint =
    trimNonEmpty(process.env.IMAGEKIT_URL_ENDPOINT) ||
    trimNonEmpty(process.env.IMG_URL_ENDPOINT);

  if (envPublic && envPrivate && envEndpoint) {
    return {
      publicKey: envPublic,
      privateKey: envPrivate,
      urlEndpoint: envEndpoint,
      source: "env",
    };
  }

  const fileCreds = readCredentialsFile();
  if (fileCreds.publicKey && fileCreds.privateKey && fileCreds.urlEndpoint) {
    return {
      publicKey: fileCreds.publicKey,
      privateKey: fileCreds.privateKey,
      urlEndpoint: fileCreds.urlEndpoint,
      source: "file",
    };
  }

  return {
    publicKey: envPublic || fileCreds.publicKey || null,
    privateKey: envPrivate || fileCreds.privateKey || null,
    urlEndpoint: envEndpoint || fileCreds.urlEndpoint || null,
    source: "none",
  };
}

/**
 * Saves ImageKit credentials to credentials.json with owner-only permissions.
 * @param {{ publicKey: string, privateKey: string, urlEndpoint: string }} creds
 */
export function saveCredentials({ publicKey, privateKey, urlEndpoint }) {
  ensureConfigDir();
  const credFile = getCredentialsPath();
  const payload = {
    publicKey: publicKey.trim(),
    privateKey: privateKey.trim(),
    urlEndpoint: urlEndpoint.trim(),
  };
  fs.writeFileSync(credFile, JSON.stringify(payload, null, 2), {
    encoding: "utf-8",
    mode: 0o600,
  });
  if (process.platform !== "win32") {
    fs.chmodSync(credFile, 0o600);
  }
}

/**
 * Removes credentials.json if it exists.
 */
export function clearCredentials() {
  try {
    fs.unlinkSync(getCredentialsPath());
  } catch (err) {
    if (err?.code !== "ENOENT") {
      throw err;
    }
  }
}

/**
 * Checks whether full credentials are configured.
 * @returns {boolean}
 */
export function hasCredentials() {
  const creds = getCredentials();
  return Boolean(creds.publicKey && creds.privateKey && creds.urlEndpoint);
}
