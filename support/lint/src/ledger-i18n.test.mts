import assert from "node:assert/strict";
import test from "node:test";

import { LAYER_I18N_RULES } from "../i18n.mts";
import { LEDGER_I18N_PLUGIN } from "../plugins.mts";
import { isUiTextName } from "./ledger-i18n.js";
import { lintSource } from "./oxlint-fixture.mts";

function reportedLines(source: string): string[] {
  const diagnostics = lintSource(source, {
    jsPlugins: [LEDGER_I18N_PLUGIN],
    rules: { "ledger-i18n/no-literal-wording": LAYER_I18N_RULES["ledger-i18n/no-literal-wording"] },
  });
  return diagnostics.map(diagnostic => {
    assert.ok(/hard-coded wording/i.test(diagnostic), `unexpected: ${diagnostic}`);
    return diagnostic.split(":")[0];
  });
}

test("names the properties that hold text a user reads", () => {
  for (const name of [
    "title",
    "subtitle",
    "label",
    "description",
    "placeholder",
    "heading",
    "body",
    "text",
    "alt",
    "cta",
    "ctaPrimary",
    "ctaLabel",
    "sheetTitle",
    "fundingLabel",
    "helperText",
    "searchPlaceholder",
    "errorDescription",
    "accessibilityLabel",
    "accessibilityHint",
    "aria-label",
    "aria-description",
  ]) {
    assert.equal(isUiTextName(name), true, name);
  }
  for (const name of ["titleKey", "labelKey", "testID", "className", "id", "name", "errorLabel"]) {
    assert.equal(isUiTextName(name), false, name);
  }
  assert.equal(isUiTextName("ctaKey"), false);
  assert.equal(isUiTextName("subtitleKey"), false);
  assert.equal(isUiTextName("catalog"), false);
});

test("reports wording assigned to a text property", () => {
  assert.deepEqual(
    reportedLines(`export const view = {
  title: "Approve on your device",
  subtitle: \`Check the address\`,
  sheetTitle: "Pick one",
  accessibilityLabel: "Close the sheet",
  ok: 1,
};
`),
    ["2", "3", "4", "5"],
  );
});

test("reports wording in the text attributes of a JSX element", () => {
  assert.deepEqual(
    reportedLines(`export const view = () => (
  <Input
    placeholder="Search assets"
    aria-label="Search"
    alt={"A coin"}
    title={\`A title\`}
    className="flex"
    testID="search-input"
    name="search"
  />
);
`),
    ["3", "4", "5", "6"],
  );
});

test("reports a string or a template literal in a JSX expression child", () => {
  assert.deepEqual(
    reportedLines(`export const view = () => (
  <div>
    <span>{"Market Banner"}</span>
    <span>{\`Discover the market\`}</span>
    <span>{" "}</span>
    <span>{"·"}</span>
  </div>
);
`),
    ["3", "4"],
  );
});

test("reports a module constant of wording that feeds a text property", () => {
  assert.deepEqual(
    reportedLines(`const APPROVE_TITLE = "Approve on your device…";
export const OTHER_LABEL = \`Other\`;
const CODE = "ABC";

export const view = () => ({ title: APPROVE_TITLE, label: OTHER_LABEL, name: APPROVE_TITLE, code: CODE, id: CODE });
export const attributes = () => <Row title={APPROVE_TITLE} />;
`),
    ["5", "5", "6"],
  );
});

test("reports wording picked among alternatives, through a type assertion", () => {
  assert.deepEqual(
    reportedLines(`const LABEL = "Top up" as const;
export const view = (isError: boolean, name?: string) => ({
  title: isError ? "Something went wrong" : "Done",
  label: name ?? "Unknown",
  description: (name || "Nothing") satisfies string,
  text: LABEL,
});
export const jsx = (isError: boolean) => <p>{isError ? "Failed" : "Saved"}</p>;
export class ErrorView {
  title = "Something failed";
  titleKey = "Something failed";
}
`),
    ["10", "3", "3", "4", "5", "6", "8", "8"],
  );
});

test("does not read a constant declared inside a function", () => {
  assert.deepEqual(
    reportedLines(`export function build() {
  const local = "Approve on your device";
  return { title: local };
}
`),
    [],
  );
});

test("does not report keys, ids, symbols, codes or computed text", () => {
  assert.deepEqual(
    reportedLines(`export const view = (t: (key: string) => string, name: string) => ({
  title: t("payTab.login.title"),
  subtitle: "payTab.login.subtitle",
  label: "verify-address",
  description: "predictions_terms_body",
  text: "someCamelCaseKey",
  body: \`Hello \${name}\`,
  placeholder: "...",
  heading: "USD",
  cta: "12.5%",
  titleKey: "Approve on your device",
  testID: "Approve on your device",
  className: "Approve on your device",
  id: "Approve on your device",
  name: "Approve on your device",
  errorLabel: "Predictions order",
});
export const jsx = (name: string) => (
  <p aria-label="payTab.close">
    {name}
    {t("a.b")}
    {\`\${name}!\`}
  </p>
);
`),
    [],
  );
});

test("does not report the label of a device intent definition", () => {
  assert.deepEqual(
    reportedLines(`export const direct = {
  label: "Rename contact",
  requiresConnectedDevice: true,
  job: undefined,
};
export const derived = () => ({ ...createScanAccountsIntentDefinition(), label: "Complete accounts" });
export const notAnIntent = { label: "Rename contact" };
`),
    ["7"],
  );
});

test("does not report an object that is not an object expression", () => {
  assert.deepEqual(
    reportedLines(`type Props = { title: string };
export function view({ title = "Default" }: Props, { label }: { label: string }) {
  return title + label;
}
`),
    [],
  );
});

test("is silenced by an oxlint-disable-next-line comment", () => {
  assert.deepEqual(
    reportedLines(`export const view = {
  // oxlint-disable-next-line ledger-i18n/no-literal-wording
  title: "Approve on your device",
};
`),
    [],
  );
});
