import fs from "fs";
import os from "os";
import path from "path";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getConfigDir } from "../src/services/config.js";
import {
  getCredentialsPath,
  getCredentials,
  saveCredentials,
  clearCredentials,
  hasCredentials,
} from "../src/services/keyring.js";

describe("credentials storage service", () => {
  const originalEnv = { ...process.env };
  let tmpDir;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.IMAGEKIT_PUBLIC_KEY;
    delete process.env.IMAGEKIT_PRIVATE_KEY;
    delete process.env.IMAGEKIT_URL_ENDPOINT;
    delete process.env.IMG_PUBLIC_KEY;
    delete process.env.IMG_PRIVATE_KEY;
    delete process.env.IMG_URL_ENDPOINT;

    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "img-test-"));
    process.env.IMG_CONFIG_DIR = tmpDir;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    if (tmpDir) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = undefined;
    }
  });

  it("should save, retrieve, and clear credentials via credentials.json", () => {
    expect(hasCredentials()).toBe(false);
    expect(getCredentials().source).toBe("none");

    saveCredentials({
      publicKey: "test_public_123",
      privateKey: "test_private_456",
      urlEndpoint: "https://ik.imagekit.io/test_account/",
    });

    const credFile = getCredentialsPath();
    expect(fs.existsSync(credFile)).toBe(true);

    const creds = getCredentials();
    expect(creds.source).toBe("file");
    expect(creds.publicKey).toBe("test_public_123");
    expect(creds.privateKey).toBe("test_private_456");
    expect(creds.urlEndpoint).toBe("https://ik.imagekit.io/test_account/");
    expect(hasCredentials()).toBe(true);

    clearCredentials();
    expect(fs.existsSync(credFile)).toBe(false);
    const clearedCreds = getCredentials();
    expect(clearedCreds.source).toBe("none");
    expect(hasCredentials()).toBe(false);
  });

  it("should not throw when clearing credentials if the file does not exist", () => {
    expect(fs.existsSync(getCredentialsPath())).toBe(false);
    expect(() => clearCredentials()).not.toThrow();
  });

  it.skipIf(process.platform === "win32")(
    "should enforce owner-only POSIX permissions and tighten loose modes",
    () => {
      const targetDir = path.join(tmpDir, "nested-config");
      process.env.IMG_CONFIG_DIR = targetDir;

      saveCredentials({
        publicKey: "pub_perm",
        privateKey: "priv_perm",
        urlEndpoint: "https://ik.imagekit.io/perm/",
      });

      const dirMode = fs.statSync(getConfigDir()).mode & 0o777;
      const fileMode = fs.statSync(getCredentialsPath()).mode & 0o777;
      expect(dirMode).toBe(0o700);
      expect(fileMode).toBe(0o600);

      fs.chmodSync(getCredentialsPath(), 0o644);
      expect(fs.statSync(getCredentialsPath()).mode & 0o777).toBe(0o644);

      saveCredentials({
        publicKey: "pub_perm_2",
        privateKey: "priv_perm_2",
        urlEndpoint: "https://ik.imagekit.io/perm2/",
      });

      expect(fs.statSync(getCredentialsPath()).mode & 0o777).toBe(0o600);
    }
  );

  it("should prioritize environment variables over saved credentials.json", () => {
    saveCredentials({
      publicKey: "file_pub",
      privateKey: "file_priv",
      urlEndpoint: "https://ik.imagekit.io/file/",
    });

    process.env.IMAGEKIT_PUBLIC_KEY = "env_pub_key";
    process.env.IMAGEKIT_PRIVATE_KEY = "env_priv_key";
    process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/env_url/";

    const creds = getCredentials();
    expect(creds.source).toBe("env");
    expect(creds.publicKey).toBe("env_pub_key");
    expect(creds.privateKey).toBe("env_priv_key");
    expect(creds.urlEndpoint).toBe("https://ik.imagekit.io/env_url/");
  });

  it("should support IMG_* env aliases and trim whitespace on save and env reads", () => {
    saveCredentials({
      publicKey: "  saved_pub  ",
      privateKey: "\tsaved_priv\n",
      urlEndpoint: "  https://ik.imagekit.io/saved/  ",
    });

    const fileCreds = getCredentials();
    expect(fileCreds.source).toBe("file");
    expect(fileCreds.publicKey).toBe("saved_pub");
    expect(fileCreds.privateKey).toBe("saved_priv");
    expect(fileCreds.urlEndpoint).toBe("https://ik.imagekit.io/saved/");

    process.env.IMG_PUBLIC_KEY = "  alias_pub  ";
    process.env.IMG_PRIVATE_KEY = "\talias_priv ";
    process.env.IMG_URL_ENDPOINT = "  https://ik.imagekit.io/alias/ \n";

    const envCreds = getCredentials();
    expect(envCreds.source).toBe("env");
    expect(envCreds.publicKey).toBe("alias_pub");
    expect(envCreds.privateKey).toBe("alias_priv");
    expect(envCreds.urlEndpoint).toBe("https://ik.imagekit.io/alias/");
  });

  it("should return source 'none' without throwing for corrupt, non-object, or incomplete files", () => {
    const credFile = getCredentialsPath();

    fs.writeFileSync(credFile, "{invalid json", "utf-8");
    expect(getCredentials()).toEqual({
      publicKey: null,
      privateKey: null,
      urlEndpoint: null,
      source: "none",
    });
    expect(hasCredentials()).toBe(false);

    fs.writeFileSync(credFile, JSON.stringify(["not", "an", "object"]), "utf-8");
    expect(getCredentials()).toEqual({
      publicKey: null,
      privateKey: null,
      urlEndpoint: null,
      source: "none",
    });

    fs.writeFileSync(credFile, JSON.stringify("str"), "utf-8");
    expect(getCredentials()).toEqual({
      publicKey: null,
      privateKey: null,
      urlEndpoint: null,
      source: "none",
    });

    fs.writeFileSync(
      credFile,
      JSON.stringify({ publicKey: "only_pub", privateKey: "   " }),
      "utf-8"
    );
    expect(getCredentials()).toEqual({
      publicKey: "only_pub",
      privateKey: null,
      urlEndpoint: null,
      source: "none",
    });
    expect(hasCredentials()).toBe(false);
  });

  it("should return source 'none' when env and file are both partial, preferring env values", () => {
    fs.writeFileSync(
      getCredentialsPath(),
      JSON.stringify({
        publicKey: "file_pub",
        privateKey: "file_priv",
      }),
      "utf-8"
    );

    process.env.IMAGEKIT_PUBLIC_KEY = "env_pub";

    const creds = getCredentials();
    expect(creds).toEqual({
      publicKey: "env_pub",
      privateKey: "file_priv",
      urlEndpoint: null,
      source: "none",
    });
    expect(hasCredentials()).toBe(false);
  });
});
