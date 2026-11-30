import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { addedWaivers, findProblems } from "./check-legacy-ui-waivers.mts";

/** A temporary repo holding `files`, keyed by path relative to it. */
function fixture(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "legacy-ui-waivers-test-"));
  for (const [file, content] of Object.entries(files)) {
    const full = path.join(root, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  return root;
}

const APPS = { "apps/mobile": ["@ledgerhq/native-ui", "styled-components"] };

const REPO = fixture({
  "apps/mobile/package.json": "{}",
  "apps/mobile/src/Legacy.tsx": 'import { Flex } from "@ledgerhq/native-ui";\n',
  "apps/mobile/src/Reexport.ts": 'export * from "styled-components/native";\n',
  "apps/mobile/src/Migrated.tsx": 'import { Box } from "@ledgerhq/lumen-ui-rnative";\n',
  "apps/mobile/src/Required.ts": 'export const ui = () => require("@ledgerhq/native-ui");\n',
  "apps/mobile/src/Dynamic.ts": 'export const ui = () => import("@ledgerhq/native-ui");\n',
  "apps/mobile/src/TypeOnly.ts": 'export type T = import("styled-components").DefaultTheme;\n',
  "apps/mobile/src/Mocked.test.ts": 'jest.mock("styled-components/native");\n',
  "apps/mobile/src/Template.ts": "export const ui = () => require(`@ledgerhq/native-ui`);\n",
  "apps/mobile/src/screens/Settings/General.tsx": 'import styled from "styled-components";\n',
  "apps/desktop/src/Other.tsx": 'import { Flex } from "@ledgerhq/react-ui";\n',
});

const REASON = "TEMPORARY.";

function check(waivers: {
  fileWaivers?: Record<string, string>;
  folderWaivers?: Record<string, string>;
}): string[] {
  return findProblems({
    repoRoot: REPO,
    fileWaivers: {},
    folderWaivers: {},
    apps: APPS,
    ...waivers,
  });
}

test("a clean list has no problem", () => {
  assert.deepEqual(
    check({
      fileWaivers: { "apps/mobile/src/Legacy.tsx": REASON, "apps/mobile/src/Reexport.ts": REASON },
      folderWaivers: { "apps/mobile/src/screens/Settings/**": REASON },
    }),
    [],
  );
});

test("a file that loads a legacy module through require, import(), a template specifier, an import type or a jest mock is not stale", () => {
  assert.deepEqual(
    check({
      fileWaivers: {
        "apps/mobile/src/Dynamic.ts": REASON,
        "apps/mobile/src/Mocked.test.ts": REASON,
        "apps/mobile/src/Required.ts": REASON,
        "apps/mobile/src/Template.ts": REASON,
        "apps/mobile/src/TypeOnly.ts": REASON,
      },
    }),
    [],
  );
});

test("a file that no longer imports a legacy module is stale", () => {
  assert.deepEqual(check({ fileWaivers: { "apps/mobile/src/Migrated.tsx": REASON } }), [
    "apps/mobile/src/Migrated.tsx: no longer imports a legacy UI module, delete its entry",
  ]);
});

test("a deleted file is stale", () => {
  assert.deepEqual(check({ fileWaivers: { "apps/mobile/src/Gone.tsx": REASON } }), [
    "apps/mobile/src/Gone.tsx: the file does not exist, delete its entry",
  ]);
});

test("a folder glob that matches no file is stale", () => {
  assert.deepEqual(
    check({
      folderWaivers: {
        "apps/mobile/src/screens/Discover/**": REASON,
        "apps/mobile/src/Gone.tsx": REASON,
      },
    }),
    [
      "apps/mobile/src/screens/Discover/**: the folder waiver matches no file, delete its entry",
      "apps/mobile/src/Gone.tsx: the folder waiver matches no file, delete its entry",
    ],
  );
});

test("a file under a folder waiver, outside the checked apps or out of order is reported", () => {
  assert.deepEqual(
    check({
      fileWaivers: {
        "apps/mobile/src/screens/Settings/General.tsx": REASON,
        "apps/desktop/src/Other.tsx": REASON,
      },
      folderWaivers: { "apps/mobile/src/screens/Settings/**": REASON },
    }),
    [
      "apps/desktop/src/Other.tsx: out of order, keep the file waivers sorted",
      "apps/mobile/src/screens/Settings/General.tsx: a folder waiver already covers it, delete its entry",
      "apps/desktop/src/Other.tsx: not in a checked app",
    ],
  );
});

test("an inline disable of a legacy-ui rule is reported, multiline or after a string included, not a string or one of another rule", () => {
  const repoRoot = fixture({
    "apps/mobile/src/New.tsx": [
      "// oxlint-disable-next-line legacy-ui/no-legacy-import",
      'import { Flex } from "@ledgerhq/native-ui";',
      "/* eslint-disable coin-families/no-family-branch, legacy-ui/no-banned-component */",
      "// oxlint-disable-next-line coin-families/no-family-branch",
      "/* eslint-disable",
      "   legacy-ui/no-legacy-import */",
      "// a legacy-ui/no-legacy-import mention that is not a directive",
      'const url = "https://example.com"; /* eslint-disable legacy-ui/no-legacy-import */',
      'const fake = "// oxlint-disable-next-line legacy-ui/no-legacy-import";',
      "const view = () => <p>// oxlint-disable-next-line legacy-ui/no-legacy-import</p>;",
      "",
    ].join("\n"),
    "apps/mobile/node_modules/pkg/index.js": "// oxlint-disable legacy-ui/no-legacy-import\n",
  });
  assert.deepEqual(findProblems({ repoRoot, fileWaivers: {}, folderWaivers: {}, apps: APPS }), [
    "apps/mobile/src/New.tsx:1: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/New.tsx:3: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/New.tsx:5: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/New.tsx:8: an inline disable silences a legacy-ui rule, remove it and use Lumen",
  ]);
});

test("a disable whose explanation names a legacy-ui rule is not reported", () => {
  const repoRoot = fixture({
    "apps/mobile/src/Log.ts": [
      "// eslint-disable-next-line no-console -- report legacy-ui/no-legacy-import violations",
      'console.log("x");',
      "/* oxlint-disable no-console -- legacy-ui/no-legacy-import */",
      "",
    ].join("\n"),
  });
  assert.deepEqual(findProblems({ repoRoot, fileWaivers: {}, folderWaivers: {}, apps: APPS }), []);
});

test("a rule-less disable is reported when it silences a legacy import or a namespace JSX element of one, outside the folder waivers, file waivers included", () => {
  const legacyImport = 'import { Flex } from "@ledgerhq/native-ui";';
  const repoRoot = fixture({
    "apps/mobile/src/Block.tsx": ["/* oxlint-disable */", legacyImport, ""].join("\n"),
    "apps/mobile/src/NextLine.tsx": [
      "// eslint-disable-next-line -- legacy layout",
      legacyImport,
      "",
    ].join("\n"),
    "apps/mobile/src/SameLine.tsx": `${legacyImport} // oxlint-disable-line\n`,
    "apps/mobile/src/Template.ts": [
      "// eslint-disable-next-line",
      "export const ui = () => require(`@ledgerhq/native-ui`);",
      "",
    ].join("\n"),
    "apps/mobile/src/Elsewhere.tsx": [
      legacyImport,
      "// eslint-disable-next-line",
      "const x = 1;",
      "export { Flex, x };",
      "",
    ].join("\n"),
    "apps/mobile/src/After.tsx": [legacyImport, "/* eslint-disable */", ""].join("\n"),
    "apps/mobile/src/Lumen.tsx": [
      "/* oxlint-disable */",
      'import { Box } from "@ledgerhq/lumen-ui-rnative";',
      "",
    ].join("\n"),
    "apps/mobile/src/Waived.tsx": ["/* oxlint-disable */", legacyImport, ""].join("\n"),
    "apps/mobile/src/Namespace.tsx": [
      'import * as UI from "@ledgerhq/native-ui";',
      "export const A = () => (",
      "  // eslint-disable-next-line",
      "  <UI.Flex />",
      ");",
      "export const B = () => (",
      "  // eslint-disable-next-line",
      "  <Other.Flex />",
      ");",
      "",
    ].join("\n"),
    "apps/mobile/src/screens/Settings/A.tsx": ["/* oxlint-disable */", legacyImport, ""].join("\n"),
  });
  const problems = findProblems({
    repoRoot,
    fileWaivers: {
      "apps/mobile/src/Namespace.tsx": REASON,
      "apps/mobile/src/Waived.tsx": REASON,
    },
    folderWaivers: { "apps/mobile/src/screens/Settings/**": REASON },
    apps: APPS,
  }).sort();
  assert.deepEqual(problems, [
    "apps/mobile/src/Block.tsx:1: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/Namespace.tsx:3: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/NextLine.tsx:1: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/SameLine.tsx:1: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/Template.ts:1: an inline disable silences a legacy-ui rule, remove it and use Lumen",
    "apps/mobile/src/Waived.tsx:1: an inline disable silences a legacy-ui rule, remove it and use Lumen",
  ]);
});

test("a legacy-ui rule in the app's suppressions file is reported", () => {
  const repoRoot = fixture({
    "apps/mobile/oxlint-suppressions.json": JSON.stringify({
      "src/New.tsx": { "legacy-ui/no-legacy-import": { count: 1 } },
      "src/Coin.tsx": { "coin-families/no-family-branch": { count: 1 } },
    }),
  });
  assert.deepEqual(findProblems({ repoRoot, fileWaivers: {}, folderWaivers: {}, apps: APPS }), [
    "apps/mobile/src/New.tsx: apps/mobile/oxlint-suppressions.json suppresses a legacy-ui rule, remove it and use Lumen",
  ]);
});

const BASE = {
  files: ["apps/mobile/src/Legacy.tsx", "apps/mobile/src/Reexport.ts"],
  folders: { "apps/mobile/src/screens/Settings/**": "newSettings" },
};

test("a file added to the waivers since the base is reported", () => {
  const current = { ...BASE, files: [...BASE.files, "apps/mobile/src/New.tsx"] };
  assert.deepEqual(addedWaivers(BASE, current, "abc123"), [
    "apps/mobile/src/New.tsx: not waived at abc123, new code never gets a waiver: use Lumen",
  ]);
});

test("a folder added to the waivers since the base is reported", () => {
  const current = {
    ...BASE,
    folders: { ...BASE.folders, "apps/mobile/src/screens/New/**": "dev-only" },
  };
  assert.deepEqual(addedWaivers(BASE, current, "abc123"), [
    "apps/mobile/src/screens/New/**: not waived at abc123, new code never gets a waiver: use Lumen",
  ]);
});

test("an entry removed since the base is not reported", () => {
  const current = { files: ["apps/mobile/src/Legacy.tsx"], folders: {} };
  assert.deepEqual(addedWaivers(BASE, current, "abc123"), []);
});
