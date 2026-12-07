#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { git } from "./git.mjs";
import { VerdictError, applyVerdicts, renderReport } from "./report.mjs";

export function render(collected, verdicts, options) {
  return renderReport(collected.meta, applyVerdicts(collected, verdicts, options), collected.notes);
}

function parseArguments(argv) {
  const options = { allowProvisional: false };
  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    if (argument === "--collected") options.collected = argv[++i];
    else if (argument === "--verdicts") options.verdicts = argv[++i];
    else if (argument === "--repo") options.repoRoot = argv[++i];
    else if (argument === "--allow-provisional") options.allowProvisional = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!options.collected) throw new Error("--collected <file> is required");
  return options;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = parseArguments(process.argv.slice(2));
  const repoRoot = options.repoRoot ?? git(process.cwd(), ["rev-parse", "--show-toplevel"]);
  const collected = JSON.parse(fs.readFileSync(options.collected, "utf8"));
  const verdicts = options.verdicts ? JSON.parse(fs.readFileSync(options.verdicts, "utf8")) : [];
  try {
    const report = render(collected, verdicts, { allowProvisional: options.allowProvisional });
    const target = path.join(repoRoot, collected.meta.reportPath);
    fs.writeFileSync(target, report);
    process.stdout.write(`Wrote ${collected.meta.reportPath}\n`);
  } catch (error) {
    if (!(error instanceof VerdictError)) throw error;
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
}
