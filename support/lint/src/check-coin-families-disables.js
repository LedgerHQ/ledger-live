// Fails on an inline disable of a coin-families rule. The plugin reports such a comment too, but a
// directive that covers the whole file silences that report with the rule's own, so this check runs
// outside oxlint. Rationale: support/lint/README.md#coin-familiesno-coin-specific-import.

import { pathToFileURL } from "node:url";

import { isCoinFamiliesDisable } from "./coin-families.js";
import { findDirectiveComments } from "./directive-comments.js";

/**
 * @param {string} dir
 * @returns {string[]} `file:line` of each inline disable of a coin-families rule below `dir`, the
 *   line being where its comment starts
 */
export function findDisables(dir) {
  return findDirectiveComments(dir, {
    // A cheap superset of a file that holds a directive: the directive word and the rule prefix
    // both have to appear in its text, wherever they sit.
    mayHoldDirective: text => text.includes("disable") && text.includes("coin-families/"),
    isDirective: isCoinFamiliesDisable,
  });
}

function main(dirs) {
  const found = dirs.flatMap(findDisables);
  if (found.length === 0) return 0;

  console.error(
    "Inline disables of coin-families rules are not allowed: a violation is baselined, never silenced.\n" +
      "See .agents/skills/coin-families-contract/SKILL.md\n\n" +
      found.join("\n"),
  );
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
