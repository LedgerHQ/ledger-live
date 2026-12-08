import { spawnSync } from "node:child_process";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../../..");
const MOBILE_PACKAGE = path.join(REPO_ROOT, "apps/ledger-live-mobile/package.json");

// Jest cannot load an ES module of node_modules, so a plain Node process reads the installed Lumen.
const SCRIPT = `
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";

const [testDir, mobilePackage] = process.argv.slice(1);
const designCore = createRequire(path.join(testDir, "x.js"))("@ledgerhq/lumen-design-core");
const { spacings, borderRadius } = designCore.ledgerLiveThemes.light;
const rnative = path.dirname(
  createRequire(mobilePackage).resolve("@ledgerhq/lumen-ui-rnative/package.json"),
);
const resolver = path.join(rnative, "dist/module/styles/theme/resolvers/resolveNegativeSpacing.js");
const { resolveNegativeSpacing } = await import(pathToFileURL(resolver).href);
console.log(JSON.stringify({ spacings, borderRadius, negativeSpacings: resolveNegativeSpacing(spacings) }));
`;

export type LumenTokens = {
  readonly spacings: Readonly<Record<string, number>>;
  readonly borderRadius: Readonly<Record<string, number>>;
  readonly negativeSpacings: Readonly<Record<string, number>>;
};

export function readLumenTokens(): LumenTokens {
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", SCRIPT, import.meta.dirname, MOBILE_PACKAGE],
    { encoding: "utf8" },
  );
  if (result.status !== 0) throw new Error(`Cannot read the installed Lumen:\n${result.stderr}`);
  return JSON.parse(result.stdout);
}
