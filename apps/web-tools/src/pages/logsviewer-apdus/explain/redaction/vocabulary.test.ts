import type { ApduRegistry } from "../../types";
import { FIXTURE_REGISTRY } from "../../fixtures/redaction";
import { isPromptSafeLiteral } from "./validators";
import { DEVICE_MODELS, FIXED_TOKENS, getVocabulary, toDeviceModel } from "./vocabulary";

const registryStrings = (registry: ApduRegistry): string[] => {
  const tables = [
    registry.common,
    registry.dashboard,
    registry.crossApp,
    ...Object.values(registry.apps),
  ];
  return [
    ...Object.keys(registry.apps),
    ...registry.dashboardNames,
    ...tables.flatMap(table =>
      Object.values(table).flatMap(entries =>
        entries.flatMap(entry => [entry.name, ...Object.values(entry.statusMessages ?? {})]),
      ),
    ),
    ...Object.values(registry.statusMessages.global),
    ...Object.values(registry.statusMessages.generic),
    ...Object.values(registry.statusMessages.byOrigin).flatMap(table => Object.values(table)),
  ];
};

describe("toDeviceModel", () => {
  it.each([
    ["nanoS", "nanoS"],
    ["nanoSP", "nanoSP"],
    ["nanoX", "nanoX"],
    ["blue", "blue"],
    ["stax", "stax"],
    ["europa", "flex"],
    ["flex", "flex"],
    ["apex", "apex"],
    ["apexp", "apex"],
  ])("should map %s to %s", (id, model) => {
    expect(toDeviceModel(id)).toBe(model);
  });

  it.each([["unknownModel"], [undefined], [null], [7], ["Alice's Stax"]])(
    "should map %j to null",
    id => {
      expect(toDeviceModel(id)).toBeNull();
    },
  );

  it("should only map to closed values", () => {
    expect(new Set(DEVICE_MODELS.values())).toEqual(
      new Set(["nanoS", "nanoSP", "nanoX", "blue", "stax", "flex", "apex"]),
    );
  });
});

describe("getVocabulary", () => {
  it("should keep every fixture registry string ASCII and prompt-safe", () => {
    expect(registryStrings(FIXTURE_REGISTRY).filter(text => !isPromptSafeLiteral(text))).toEqual(
      [],
    );
  });

  it("should build the same vocabulary object once per registry", () => {
    expect(getVocabulary(FIXTURE_REGISTRY)).toBe(getVocabulary(FIXTURE_REGISTRY));
  });

  it("should list registry app keys and dashboard names", () => {
    const vocab = getVocabulary(FIXTURE_REGISTRY);
    expect(vocab.appKeys.has("Bitcoin")).toBe(true);
    expect(vocab.appKeys.has("BOLOS")).toBe(false);
    expect(vocab.appNames.has("BOLOS")).toBe(true);
  });

  it("should list every registry command name", () => {
    const vocab = getVocabulary(FIXTURE_REGISTRY);
    [
      "getAppAndVersion",
      "listApps",
      "renameContact",
      "getExtendedPubkey",
      "storeTransaction",
    ].forEach(name => expect(vocab.commandNames.has(name)).toBe(true));
  });

  it("should drop app keys and names that are not prompt-safe", () => {
    const vocab = getVocabulary({
      ...FIXTURE_REGISTRY,
      apps: {
        ...FIXTURE_REGISTRY.apps,
        "<script>": { e001: [{ name: "evil&name", origin: "x" }] },
      },
    });
    expect(vocab.appKeys.has("<script>")).toBe(false);
    expect(vocab.commandNames.has("evil&name")).toBe(false);
  });

  it("should mask registry tokens and fixed JSON tokens but never hex-only or digit-only tokens", () => {
    const tokens = getVocabulary(FIXTURE_REGISTRY).staticTokens;
    [
      "provideERC20TokenInformation",
      "Ethereum",
      "Bitcoin",
      "LICENSING",
      "Invalid",
      "kitResult",
    ].forEach(token => expect(tokens.has(token)).toBe(true));
    ["9000", "6985", "e000", "a", "Ab"].forEach(token => expect(tokens.has(token)).toBe(false));
    FIXED_TOKENS.forEach(token => expect(tokens.has(token)).toBe(true));
  });

  it("should tolerate labels without any token", () => {
    const vocab = getVocabulary({
      ...FIXTURE_REGISTRY,
      statusMessages: { ...FIXTURE_REGISTRY.statusMessages, generic: { "6f00": "???" } },
    });
    expect(vocab.staticTokens.has("???")).toBe(false);
  });

  it("should tolerate entries without status messages", () => {
    const vocab = getVocabulary({
      ...FIXTURE_REGISTRY,
      common: { b001: [{ name: "getAppAndVersion", origin: "x" }] },
    });
    expect(vocab.commandNames.has("getAppAndVersion")).toBe(true);
  });
});
