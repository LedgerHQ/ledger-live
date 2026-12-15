import { spawnSync } from "node:child_process";

// Jest cannot load an ES module of node_modules, so a plain Node process reads the installed Lumen.
const SCRIPT = `
import { createRequire } from "node:module";
import path from "node:path";

const designCore = createRequire(path.join(process.argv[1], "x.js"))("@ledgerhq/lumen-design-core");
const { spacings, borderRadius } = designCore.ledgerLiveThemes.light;
console.log(JSON.stringify({ spacings, borderRadius }));
`;

export type LumenTokens = {
  readonly spacings: Readonly<Record<string, number>>;
  readonly borderRadius: Readonly<Record<string, number>>;
};

export function readLumenTokens(): LumenTokens {
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", SCRIPT, import.meta.dirname],
    { encoding: "utf8" },
  );
  if (result.status !== 0) throw new Error(`Cannot read the installed Lumen:\n${result.stderr}`);
  return JSON.parse(result.stdout);
}
