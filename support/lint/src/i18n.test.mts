import assert from "node:assert/strict";
import test from "node:test";

import { I18N_RULES } from "../i18n.mts";
import { I18N_PLUGIN } from "../plugins.mts";
import { lintSource } from "./oxlint-fixture.mts";

function optionsOf(rules: typeof I18N_RULES): Record<string, unknown> {
  const entry = rules["i18next/no-literal-string"];
  return Array.isArray(entry) && typeof entry[1] === "object" ? { ...entry[1] } : {};
}

function reportedLines(source: string, options: Record<string, unknown> = {}): string[] {
  const diagnostics = lintSource(source, {
    jsPlugins: [I18N_PLUGIN],
    rules: { "i18next/no-literal-string": ["error", { ...optionsOf(I18N_RULES), ...options }] },
  });
  return diagnostics.map(diagnostic => {
    assert.ok(diagnostic.includes("disallow literal string"), `unexpected: ${diagnostic}`);
    return diagnostic.split(":")[0];
  });
}

test("reports English text in JSX", () => {
  assert.deepEqual(
    reportedLines(`export const view = () => (
  <div>
    <span>Hello world</span>
    <p>Some wording {count} items</p>
  </div>
);
`),
    ["3", "4", "4"],
  );
});

test("reports text inside a Trans element", () => {
  assert.deepEqual(
    reportedLines(`export const view = () => <Trans i18nKey="a">Hello world</Trans>;\n`),
    ["1"],
  );
});

test("reports a middle dot that the symbol exclusion does not cover", () => {
  assert.deepEqual(
    reportedLines(`export const view = (label: string) => <span>{label} ·</span>;\n`),
    ["1"],
  );
});

test("does not report translated text, symbols, numbers or upper case text", () => {
  assert.deepEqual(
    reportedLines(`export const view = (t: (key: string) => string) => (
  <div className="plain text" title="Plain title">
    <span>{t("some.key")}</span>
    <span>{"Plain expression"}</span>
    <span>{\`\${t("some.key")} · \`}</span>
    <span>12.5%</span>
    <span>USD</span>
    <span> - </span>
    <span>−</span>
  </div>
);
`),
    [],
  );
});

test("is silenced by an oxlint-disable-next-line comment", () => {
  assert.deepEqual(
    reportedLines(`export const view = () => (
  // oxlint-disable-next-line i18next/no-literal-string
  <span>Hello world</span>
);
`),
    [],
  );
});

test("tells JSX from other code through the ancestors of a node", () => {
  assert.deepEqual(
    reportedLines(
      `export const outside = "Hello world";
export const view = () => <span title="Plain title">{"Plain expression"}</span>;
`,
      { mode: "jsx-only" },
    ),
    ["2", "2"],
  );
});
