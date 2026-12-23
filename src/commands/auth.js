import fs from "fs";
import { confirm } from "@inquirer/prompts";
import pc from "picocolors";
import {
  getCredentials,
  getCredentialsPath,
  clearCredentials,
  hasCredentials,
} from "../services/keyring.js";
import { testConnection } from "../services/imagekit.js";
import { runOnboardingWizard } from "./init.js";
import {
  printSuccess,
  printError,
  printInfo,
  printWarning,
  printSummary,
  createSpinner,
} from "../utils/ui.js";

/**
 * Ensures the user has configured credentials, or prompts to run onboarding.
 * @returns {Promise<boolean>}
 */
export async function ensureAuthenticated() {
  if (hasCredentials()) {
    return true;
  }

  printWarning("No ImageKit credentials configured on this system.");
  const shouldSetup = await confirm({
    message: "Would you like to run the onboarding setup wizard now?",
    default: true,
  });

  if (shouldSetup) {
    await runOnboardingWizard();
    return hasCredentials();
  }

  return false;
}

/**
 * Handles 'img auth login' command.
 */
export async function handleAuthLogin() {
  await runOnboardingWizard({ reauth: true });
}

/**
 * Handles 'img auth status' command.
 */
export async function handleAuthStatus() {
  const creds = getCredentials();

  if (!creds.publicKey && !creds.privateKey) {
    printWarning("No credentials found in local credentials file or environment variables.");
    console.log(`Run ${pc.cyan("img init")} or ${pc.cyan("img auth login")} to authenticate.`);
    return;
  }

  const maskedPrivate = creds.privateKey
    ? `${creds.privateKey.slice(0, 6)}••••••••••••${creds.privateKey.slice(-4)}`
    : "Not configured";

  const spinner = createSpinner("Testing connection with ImageKit API...").start();
  const testRes = await testConnection(creds);

  if (testRes.success) {
    spinner.succeed(pc.green("Connection status: Connected & Authorized"));
  } else {
    spinner.fail(pc.red(`Connection status: Error (${testRes.message})`));
  }

  const summaryRows = [
    [
      "Storage Provider",
      creds.source === "file" ? "Credentials File" : "Environment Variables",
    ],
  ];
  if (creds.source === "file") {
    summaryRows.push(["Credentials File", getCredentialsPath()]);
  }
  summaryRows.push(
    ["Public Key", creds.publicKey || pc.dim("(not set)")],
    ["URL Endpoint", creds.urlEndpoint || pc.dim("(not set)")],
    ["Private Key", maskedPrivate],
    ["Status", testRes.success ? pc.green("Active") : pc.red("Invalid / Expired")]
  );

  printSummary("img Authentication Status", summaryRows);
}

/**
 * Handles 'img auth logout' command.
 */
export async function handleAuthLogout() {
  if (!hasCredentials()) {
    printInfo("No credentials currently stored.");
    return;
  }

  const creds = getCredentials();
  const fileExists = fs.existsSync(getCredentialsPath());

  if (!fileExists && creds.source === "env") {
    printInfo(
      "Credentials are currently provided via environment variables (not a saved file) and cannot be deleted by `img auth logout`."
    );
    return;
  }

  const shouldLogout = await confirm({
    message: "Are you sure you want to remove saved ImageKit credentials?",
    default: false,
  });

  if (!shouldLogout) {
    printInfo("Logout cancelled.");
    return;
  }

  clearCredentials();
  printSuccess("Credentials cleared from local credentials file.");

  if (creds.source === "env") {
    printInfo(
      "Environment variables are still set and will continue to be used for authentication."
    );
  }
}
