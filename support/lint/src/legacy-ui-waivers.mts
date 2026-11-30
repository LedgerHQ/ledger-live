// Files and folders allowed to keep their legacy UI imports, keyed by posix path from the repo root.
// The list only shrinks: never add an entry for new code; delete an entry in the PR that migrates or deletes its file.
// Entries: legacy-ui-waivers.json. See `PROBLEMS` in check-legacy-ui-waivers.mts. Rationale: support/lint/README.md#legacy-ui.

import fs from "node:fs";

/** The shape of `legacy-ui-waivers.json`. */
export interface WaiverData {
  /** One sorted posix path per file, so that clearing a waiver is a one-line diff. */
  files: string[];
  /** A glob per folder, with the feature flag whose cleanup deletes it, or `dev-only`. */
  folders: Record<string, string>;
}

/** The posix path of the waiver data from the repo root. */
export const WAIVERS_FILE = "support/lint/src/legacy-ui-waivers.json";

const LEGACY_IMPORT =
  "TEMPORARY. Imports a module listed in its app's `legacyUiLint({ modules })`. Exit condition: " +
  "migrate the file to Lumen, then delete this entry.";

/** The reason of a folder that the flag's cleanup deletes. */
function dyingWithFlag(flag: string): string {
  return (
    `TEMPORARY. Legacy screens replaced behind the ${flag} feature flag. Exit condition: the ` +
    "flag's cleanup deletes them, then delete this entry."
  );
}

const DEV_ONLY_FOLDER = "dev-only";

const DEV_ONLY =
  "TEMPORARY. Dev-only screens, never shown to users. Exit condition: migrate them to Lumen or " +
  "delete them, then delete this entry.";

/** Parses the text of `legacy-ui-waivers.json`. */
export function parseWaiverData(text: string): WaiverData {
  const { files, folders } = JSON.parse(text);
  if (!Array.isArray(files) || typeof folders !== "object" || folders === null) {
    throw new Error(`${WAIVERS_FILE} must hold { "files": [...], "folders": { ... } }`);
  }
  return { files, folders };
}

/** The waiver data on disk. */
export const WAIVER_DATA = parseWaiverData(
  fs.readFileSync(new URL("./legacy-ui-waivers.json", import.meta.url), "utf8"),
);

/**
 * Globs of the files that no `legacy-ui` rule checks, not even `no-banned-component`: folders deleted
 * whole by a feature flag cleanup, and dev-only screens.
 */
const FOLDER_WAIVERS: Record<string, string> = Object.fromEntries(
  Object.entries(WAIVER_DATA.folders).map(([glob, flag]) => [
    glob,
    flag === DEV_ONLY_FOLDER ? DEV_ONLY : dyingWithFlag(flag),
  ]),
);

/**
 * Files `no-legacy-import` skips, one per file that imported a legacy module. `no-banned-component`
 * still checks them.
 */
const FILE_WAIVERS: Record<string, string> = Object.fromEntries(
  WAIVER_DATA.files.map(file => [file, LEGACY_IMPORT]),
);

export { FILE_WAIVERS, FOLDER_WAIVERS };
