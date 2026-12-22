import childProcess from "child_process";
import fs from "fs";
import { createRequire } from "module";
import path from "path";
import * as dotenv from "dotenv";
import { prerelease } from "semver";
import type { Plugins } from "@rspack/core";
import pkg from "../../package.json" with { type: "json" };

export const lldRoot = path.resolve(import.meta.dirname, "..", "..");

let GIT_REVISION = process.env.GIT_REVISION;

if (!GIT_REVISION) {
  try {
    GIT_REVISION = childProcess.execSync("git rev-parse --short HEAD").toString("utf8").trim();
  } catch {
    GIT_REVISION = "unknown";
  }
}

const parsed = prerelease(pkg.version);
let PRERELEASE = false;
let CHANNEL: string | null = null;
if (parsed) {
  PRERELEASE = !!(parsed && parsed.length);
  CHANNEL = String(parsed[0]);
}

/**
 * Determines which .env file to use based on environment.
 * NIGHTLY is checked first so a stray TESTING or STAGING cannot change how nightlies are built.
 */
function getDotEnvFile(): string {
  if (process.env.NIGHTLY) return ".env.staging";
  if (process.env.TESTING) return ".env.testing";
  if (process.env.STAGING) return ".env.staging";
  if (process.env.NODE_ENV === "production") return ".env.production";
  return ".env";
}

export const DOTENV_FILE = getDotEnvFile();

// Prereleases (--pre) also bundle with .env.production, only their version sets them apart.
const PRODUCTION = DOTENV_FILE === ".env.production" && !PRERELEASE;

// Signed release and prerelease bundles: no launch switch or environment variable can reach them.
const LOCKED_DOWN = DOTENV_FILE === ".env.production";

// Nightlies use staging services with the production Firebase project, like mobile nightlies.
const FIREBASE_OVERRIDE_FILE = process.env.NIGHTLY ? ".env.production" : null;

// Load .env so DATADOG_* are available for local builds
dotenv.config({ path: path.resolve(lldRoot, DOTENV_FILE) });

const DATADOG_APPLICATION_ID = process.env.DATADOG_APPLICATION_ID;
const DATADOG_CLIENT_TOKEN = process.env.DATADOG_CLIENT_TOKEN;
const DATADOG_SITE = process.env.DATADOG_SITE ?? "datadoghq.eu";
const DATADOG_ENV = process.env.DATADOG_ENV;

function readDotEnv(envPath: string): Record<string, string> {
  try {
    const envFile = path.resolve(lldRoot, envPath);
    if (fs.existsSync(envFile)) {
      return dotenv.parse(fs.readFileSync(envFile));
    }
  } catch {
    // Ignore errors
  }
  return {};
}

/**
 * Reads and parses a dotenv file, returning define entries
 */
export function buildDotEnvDefine(envPath: string): Record<string, string> {
  const config = readDotEnv(envPath);
  if (FIREBASE_OVERRIDE_FILE) {
    for (const [key, value] of Object.entries(readDotEnv(FIREBASE_OVERRIDE_FILE))) {
      if (key.startsWith("FIREBASE_")) config[key] = value;
    }
  }
  const define: Record<string, string> = {};
  Object.entries(config).forEach(([key, value]) => {
    define[`process.env.${key}`] = JSON.stringify(value);
  });
  return define;
}

/**
 * Env vars the app reads through `@shared/env` (getEnv/useEnv) instead of as a literal
 * `process.env.X` expression. DefinePlugin cannot reach those, so they travel as one object
 * that src/renderer/bootstrap/process.ts merges into the renderer environment at boot.
 */
const BUILD_ENV_NAMES = [
  "CARD_BAANX_API_URL",
  "CARD_BAANX_CLIENT_KEY",
  "CARD_BAANX_HOSTED_UI",
  "CARD_BAANX_US_APP_ID",
  "CARD_BAANX_LOGIN_MANIFEST_ID",
  "CARD_BAANX_HOSTED_MANIFEST_ID",
  "CARD_OAUTH_REDIRECT_URI",
];

function buildEnvsDefine(): string {
  const envs: Record<string, string> = {};
  for (const name of BUILD_ENV_NAMES) {
    const value = process.env[name];
    if (value) envs[name] = value;
  }
  return JSON.stringify(envs);
}

/**
 * Build environment defines for main process
 */
export function buildMainEnv(
  mode: "development" | "production",
  argv?: { port?: number },
): Record<string, string> {
  const env: Record<string, string> = {
    __DEV__: JSON.stringify(mode === "development"),
    __APP_VERSION__: JSON.stringify(pkg.version),
    __GIT_REVISION__: JSON.stringify(GIT_REVISION),
    __DATADOG_APPLICATION_ID__: JSON.stringify(DATADOG_APPLICATION_ID || null),
    __DATADOG_CLIENT_TOKEN__: JSON.stringify(DATADOG_CLIENT_TOKEN || null),
    __DATADOG_SITE__: JSON.stringify(DATADOG_SITE || null),
    __DATADOG_ENV__: JSON.stringify(DATADOG_ENV || null),
    // See: https://github.com/node-formidable/formidable/issues/337
    "global.GENTLY": JSON.stringify(false),
    __PRODUCTION__: JSON.stringify(PRODUCTION),
    __LOCKED_DOWN__: JSON.stringify(LOCKED_DOWN),
    __PRERELEASE__: JSON.stringify(PRERELEASE),
    __CHANNEL__: JSON.stringify(CHANNEL),
    __UPDATE_CHECK_PUBKEY__: JSON.stringify(process.env.UPDATE_CHECK_PUBKEY || null),
  };

  if (mode === "development" && argv?.port) {
    env.INDEX_URL = JSON.stringify(`http://localhost:${argv.port}/index.html`);
  }

  return env;
}

const FIREBASE_ENVS = ["production", "staging", "testing", "development"];

function firebaseConfigsByEnv() {
  return Object.fromEntries(
    FIREBASE_ENVS.map(env => {
      const vars = readDotEnv(`.env.${env}`);
      const config = vars.FIREBASE_API_KEY
        ? {
            apiKey: vars.FIREBASE_API_KEY,
            authDomain: vars.FIREBASE_AUTH_DOMAIN,
            projectId: vars.FIREBASE_PROJECT_ID,
            storageBucket: vars.FIREBASE_STORAGE_BUCKET,
            messagingSenderId: vars.FIREBASE_MESSAGING_SENDER_ID,
            appId: vars.FIREBASE_APP_ID,
          }
        : null;
      return [env, config];
    }),
  );
}

/**
 * Build environment defines for renderer process
 */
export function buildRendererEnv(mode: "development" | "production"): Record<string, string> {
  return {
    __DEV__: JSON.stringify(mode === "development"),
    __APP_VERSION__: JSON.stringify(pkg.version),
    __GIT_REVISION__: JSON.stringify(GIT_REVISION),
    __DATADOG_APPLICATION_ID__: JSON.stringify(DATADOG_APPLICATION_ID || null),
    __DATADOG_CLIENT_TOKEN__: JSON.stringify(DATADOG_CLIENT_TOKEN || null),
    __DATADOG_SITE__: JSON.stringify(DATADOG_SITE || null),
    __DATADOG_ENV__: JSON.stringify(DATADOG_ENV || null),
    __PRODUCTION__: JSON.stringify(PRODUCTION),
    __PRERELEASE__: JSON.stringify(PRERELEASE),
    __CHANNEL__: JSON.stringify(CHANNEL),
    __BUILD_ENVS__: buildEnvsDefine(),
    __FIREBASE_ENV_CONFIGS__: JSON.stringify(
      mode === "development" ? firebaseConfigsByEnv() : null,
    ),
    "process.env.NODE_ENV": JSON.stringify(mode),
    // No `.env` file is committed for dev builds. A local one can still set another profile: the
    // `buildDotEnvDefine()` entries come after these. Without one, a packaged build is prod: its
    // profile never comes from the launch environment.
    "process.env.CONFIG_PROFILE": JSON.stringify(mode === "development" ? "staging" : "prod"),
  };
}

export { pkg, GIT_REVISION, PRERELEASE, CHANNEL };

const RSDOCTOR_LINTER = {
  level: "Warn" as const,
  rules: {
    "duplicate-package": ["Warn", { checkVersion: "major" as const, ignore: [] }],
    "loader-performance": ["Warn", { threshold: 8000 }],
    "ecma-version-check": ["Warn", {}],
    "default-import-check": ["Warn", { ignore: [] }],
    "module-mixed-chunks": ["Warn", { ignore: ["node_modules/"] }],
  },
};

export const isRsdoctorEnabled = () =>
  Boolean(process.env.RSDOCTOR && process.env.RSDOCTOR !== "0");

export function getRsdoctorPlugin(bundleName: string): Plugins {
  if (isRsdoctorEnabled()) {
    const { RsdoctorRspackPlugin } = createRequire(import.meta.url)("@rsdoctor/core");
    const isCI = process.env.CI === "true" || process.env.CI === "1";
    const repoRoot = path.resolve(lldRoot, "..", "..");
    const reportDir = path.join(repoRoot, "rsdoctor", `desktop-${bundleName}`);
    const options = isCI
      ? {
          disableClientServer: true,
          linter: RSDOCTOR_LINTER,
          output: {
            mode: "brief" as const,
            options: { type: ["json" as const] },
            reportDir,
          },
        }
      : {
          linter: RSDOCTOR_LINTER,
          output: {
            mode: "brief" as const,
            options: {
              type: ["html" as const, "json" as const],
              htmlOptions: { reportHtmlName: "report.html" },
            },
            reportDir,
          },
        };
    return [new RsdoctorRspackPlugin(options)] as Plugins;
  }
  return [];
}
