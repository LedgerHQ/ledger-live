// Fails on an inline disable of an i18n rule, or of every rule. Mobile ran the rule with
// `noInlineConfig`, so wording could not be silenced there; this check keeps that guarantee now that
// oxlint honours the directives. It runs outside oxlint because a directive for the whole file
// silences the rule's own report of it. Rationale: support/lint/README.md#i18nextno-literal-string.

import { pathToFileURL } from "node:url";

import { disabledRules, findDirectiveComments } from "./directive-comments.js";

const I18N_RULE = /^(?:i18next|ledger-i18n)(?:\/|$)/;

/**
 * @param {string} commentValue the text of one whole comment, without its delimiters
 * @returns {boolean} whether it disables an i18n rule, by name or by naming no rule at all
 */
export function isI18nDisable(commentValue) {
  const rules = disabledRules(commentValue);
  if (!rules) return false;
  return rules.length === 0 || rules.some(rule => I18N_RULE.test(rule));
}

/**
 * @param {string} dir
 * @returns {string[]} `file:line` of each inline disable of an i18n rule below `dir`, the line being
 *   where its comment starts
 */
export function findDisables(dir) {
  return findDirectiveComments(dir, {
    mayHoldDirective: text => text.includes("disable"),
    isDirective: isI18nDisable,
  });
}

function main(dirs) {
  const found = dirs.flatMap(findDisables);
  if (found.length === 0) return 0;

  console.error(
    "Inline disables of i18n rules are not allowed: put the wording in a translation key.\n" +
      "A disable that names no rule disables them too.\n" +
      "See .agents/skills/i18n-keys/SKILL.md\n\n" +
      found.join("\n"),
  );
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
