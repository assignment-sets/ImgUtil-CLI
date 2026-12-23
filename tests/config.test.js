import fs from "fs";
import os from "os";
import path from "path";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getConfigDir,
  getConfigFilePath,
  getConfig,
  setConfig,
  resetConfig,
} from "../src/services/config.js";

describe("config service", () => {
  const originalEnv = { ...process.env };
  const originalPlatformDescriptor = Object.getOwnPropertyDescriptor(
    process,
    "platform"
  );
  let tmpDir;

  beforeEach(() => {
    process.env = { ...originalEnv };
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "img-test-"));
    process.env.IMG_CONFIG_DIR = tmpDir;
  });

  afterEach(() => {
    if (originalPlatformDescriptor) {
      Object.defineProperty(process, "platform", originalPlatformDescriptor);
    }
    process.env = { ...originalEnv };
    if (tmpDir) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = undefined;
    }
  });

  it("should return default config when freshly initialized", () => {
    resetConfig();
    const config = getConfig();
    expect(config.autoCopy).toBe(true);
    expect(config.autoOpen).toBe(false);
    expect(Array.isArray(config.defaultTags)).toBe(true);
  });

  it("should update config values and persist them", () => {
    resetConfig();
    setConfig({ autoCopy: false, autoOpen: true });
    const updated = getConfig();
    expect(updated.autoCopy).toBe(false);
    expect(updated.autoOpen).toBe(true);
  });

  describe("getConfigDir and getConfigFilePath", () => {
    it("should respect IMG_CONFIG_DIR override", () => {
      const customDir = path.join(tmpDir, "custom");
      process.env.IMG_CONFIG_DIR = customDir;
      expect(getConfigDir()).toBe(customDir);
      expect(getConfigFilePath()).toBe(path.join(customDir, "config.json"));
    });

    it("should respect XDG_CONFIG_HOME override on POSIX", () => {
      delete process.env.IMG_CONFIG_DIR;
      process.env.XDG_CONFIG_HOME = path.join(tmpDir, "xdg");
      Object.defineProperty(process, "platform", {
        value: "linux",
        configurable: true,
      });

      expect(getConfigDir()).toBe(path.join(tmpDir, "xdg", "img"));
    });

    it("should default to ~/.config/img on POSIX when no overrides are set", () => {
      delete process.env.IMG_CONFIG_DIR;
      delete process.env.XDG_CONFIG_HOME;
      Object.defineProperty(process, "platform", {
        value: "linux",
        configurable: true,
      });

      expect(getConfigDir()).toBe(path.join(os.homedir(), ".config", "img"));
    });

    it("should use APPDATA on mocked win32 platform", () => {
      delete process.env.IMG_CONFIG_DIR;
      const fakeAppData = path.join(tmpDir, "AppData", "Roaming");
      process.env.APPDATA = fakeAppData;
      Object.defineProperty(process, "platform", {
        value: "win32",
        configurable: true,
      });

      expect(getConfigDir()).toBe(path.join(fakeAppData, "img"));
      expect(getConfigFilePath()).toBe(
        path.join(fakeAppData, "img", "config.json")
      );
    });
  });
});
