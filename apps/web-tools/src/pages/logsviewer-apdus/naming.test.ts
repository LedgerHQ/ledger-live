import { parseApdu } from "./apdu";
import {
  BOLOS_LEGACY_ORIGIN,
  CONTACTS_KIT_ORIGIN,
  COSMOS_KIT_ORIGIN,
  COSMOS_LEGACY_ORIGIN,
  DMK_ORIGIN,
  ETH_KIT_ORIGIN,
  ETH_LEGACY_ORIGIN,
  REGISTRY_FIXTURE,
  SOLANA_KIT_ORIGIN,
} from "./fixtures/registryFixture";
import {
  describeStatus,
  displayName,
  kitOriginsOf,
  own,
  resolveCommand,
  type ResolveCommandInput,
} from "./naming";
import type { ApduCommandEntry, ApduRegistry, ParsedApdu } from "./types";

function apduOf(hex: string): ParsedApdu {
  const apdu = parseApdu(hex);
  if (!apdu) throw new Error(`invalid test APDU ${hex}`);
  return apdu;
}

function resolve(hex: string, overrides: Partial<ResolveCommandInput> = {}) {
  return resolveCommand({
    apdu: apduOf(hex),
    layer: "app",
    hints: [],
    registry: REGISTRY_FIXTURE,
    ...overrides,
  });
}

describe("own", () => {
  it("should return the value when the record has the key", () => {
    expect(own({ a: 1 }, "a")).toBe(1);
  });

  it("should ignore inherited keys when the key comes from the prototype", () => {
    expect(own({}, "constructor")).toBeUndefined();
  });

  it("should return undefined when there is no record", () => {
    expect(own(undefined, "a")).toBeUndefined();
  });
});

describe("displayName", () => {
  it("should lowercase the first letter when the name starts with a capital", () => {
    expect(displayName("SetWithdrawalIndex")).toBe("setWithdrawalIndex");
  });
});

describe("kitOriginsOf", () => {
  it("should list the DMK kit origins when the registry has kit and legacy sources", () => {
    const origins = kitOriginsOf(REGISTRY_FIXTURE);
    expect(origins.has(ETH_KIT_ORIGIN)).toBe(true);
    expect(origins.has(ETH_LEGACY_ORIGIN)).toBe(false);
  });
});

describe("resolveCommand", () => {
  it("should read the common table when the CLA is B0", () => {
    expect(resolve("b001000000", { layer: "unknown" })).toEqual({
      name: "getAppAndVersion",
      source: "registry",
      candidates: [],
      entries: [{ name: "getAppAndVersion", origin: DMK_ORIGIN }],
      logHint: undefined,
      consumedHints: 0,
    });
  });

  it("should read the dashboard table when the layer is os", () => {
    expect(resolve("e001000000", { layer: "os" })).toMatchObject({
      name: "getOsVersion",
      source: "registry",
    });
  });

  it("should read the table app when the layer is app", () => {
    expect(resolve("e006000000", { tableApp: "Solana" })).toMatchObject({
      name: "getAppConfiguration",
      entries: [{ name: "getAppConfiguration", origin: SOLANA_KIT_ORIGIN }],
    });
  });

  it("should fall back to the cross-app table when the app table has no entry", () => {
    expect(resolve("e02e000000", { tableApp: "Ethereum" })).toMatchObject({
      name: "renameContact",
      source: "registry",
      entries: [{ name: "renameContact", origin: CONTACTS_KIT_ORIGIN }],
    });
  });

  it("should read the cross-app table when the open app has no table", () => {
    expect(resolve("e02e000000")).toMatchObject({ name: "renameContact", source: "registry" });
  });

  it("should treat the key as unknown when the table app is not in the registry", () => {
    expect(resolve("e006000000", { tableApp: "Orphan" })).toMatchObject({
      name: "CLA e0 INS 06",
      source: "generic",
    });
  });

  it("should keep the entries matching P1 and P2 when the sets allow it", () => {
    expect(resolve("e004000100", { tableApp: "Ethereum" })).toMatchObject({
      name: "storeTransaction",
      entries: [{ name: "storeTransaction", origin: ETH_KIT_ORIGIN, p2: [1] }],
    });
  });

  it("should keep every entry when the P1 filter would empty the list", () => {
    expect(resolve("e020050000", { tableApp: "Ethereum" })).toMatchObject({
      name: "getChallenge / provideTrustedName",
      source: "registry",
    });
  });

  it("should drop legacy entries when a kit entry matches", () => {
    expect(resolve("e002000000", { tableApp: "Ethereum" }).entries).toEqual([
      { name: "getAddress", origin: ETH_KIT_ORIGIN },
    ]);
  });

  it("should keep legacy entries when no kit entry survives the filter", () => {
    expect(resolve("e004000700", { tableApp: "Ethereum" }).entries).toEqual([
      { name: "signTransaction", origin: ETH_LEGACY_ORIGIN },
    ]);
  });

  it("should lowercase the first letter when the registry name is capitalised", () => {
    expect(resolve("e010000000", { tableApp: "Ethereum" }).name).toBe("setWithdrawalIndex");
  });

  it("should dedupe names case-insensitively when two origins differ in casing", () => {
    const registry: ApduRegistry = {
      ...REGISTRY_FIXTURE,
      apps: {
        Test: {
          e099: [
            { name: "FooBar", origin: "hw-app-a" },
            { name: "fooBar", origin: "hw-app-b" },
          ],
        },
      },
    };
    expect(resolve("e099000000", { tableApp: "Test", registry }).name).toBe("fooBar");
  });

  it("should apply a consistent hint and consume it with every older hint", () => {
    expect(
      resolve("b001000000", { layer: "os", hints: ["openApp", "getAppAndVersion", "listApps"] }),
    ).toMatchObject({ name: "getAppAndVersion", source: "log", consumedHints: 2 });
  });

  it("should match a hint case-insensitively when its casing differs", () => {
    expect(
      resolve("e010000000", { tableApp: "Ethereum", hints: ["setWithdrawalIndex"] }),
    ).toMatchObject({ name: "setWithdrawalIndex", source: "log", consumedHints: 1 });
  });

  it("should report a disagreeing adjacent hint without applying it", () => {
    expect(
      resolve("e006000000", {
        tableApp: "Ethereum",
        hints: ["signTransaction"],
        adjacentHint: "signTransaction",
      }),
    ).toMatchObject({
      name: "getAppConfiguration",
      source: "registry",
      logHint: "signTransaction",
      consumedHints: 0,
    });
  });

  it("should not report the adjacent hint when it is the applied one", () => {
    expect(
      resolve("b001000000", {
        layer: "os",
        hints: ["getAppAndVersion"],
        adjacentHint: "getAppAndVersion",
      }).logHint,
    ).toBeUndefined();
  });

  it("should take the app from the hint when the app is unknown", () => {
    expect(resolve("e002000000", { layer: "unknown", hints: ["getAddress"] })).toMatchObject({
      name: "getAddress",
      source: "log",
      appLabelApp: "Ethereum",
      tableApp: "Ethereum",
    });
  });

  it("should leave the app unset when the hint is not pooled", () => {
    expect(resolve("e002000000", { tableApp: "Ethereum", hints: ["getAddress"] })).toMatchObject({
      appLabelApp: undefined,
      tableApp: undefined,
    });
  });

  it("should guess the name and app when the app is unknown and one app matches", () => {
    expect(resolve("e004000000", { layer: "unknown" })).toEqual({
      name: "signTransaction",
      source: "guess",
      candidates: ["Ethereum: signTransaction"],
      entries: [{ name: "signTransaction", origin: ETH_KIT_ORIGIN, p2: [0] }],
      appLabelApp: "Ethereum",
      tableApp: "Ethereum",
      logHint: undefined,
      consumedHints: 0,
    });
  });

  it("should guess the name without an app when several apps share it", () => {
    expect(resolve("e006000000", { layer: "unknown" })).toMatchObject({
      name: "getAppConfiguration",
      source: "guess",
      candidates: ["Ethereum: getAppConfiguration", "Solana: getAppConfiguration"],
      appLabelApp: undefined,
      tableApp: undefined,
    });
  });

  it("should exclude the library host table when the app is unknown", () => {
    expect(resolve("e006000000", { layer: "unknown", libraryHost: "Ethereum" })).toMatchObject({
      name: "getAppConfiguration",
      appLabelApp: "Solana",
      tableApp: "Solana",
    });
  });

  it("should guess a dashboard command with the OS label when only the dashboard matches", () => {
    expect(resolve("e001000000", { layer: "unknown" })).toMatchObject({
      name: "getOsVersion",
      source: "guess",
      appLabelApp: "OS",
      tableApp: undefined,
    });
  });

  it("should guess a cross-app command without an app label when only it matches", () => {
    expect(resolve("e02e000000", { layer: "unknown" })).toMatchObject({
      name: "renameContact",
      source: "guess",
      candidates: ["Any app: renameContact"],
      appLabelApp: undefined,
    });
  });

  it("should stay generic with candidates when several names match an unknown app", () => {
    expect(resolve("e010000000", { layer: "unknown", adjacentHint: "getBatteryStatus" })).toEqual({
      name: "CLA e0 INS 10",
      source: "generic",
      candidates: ["OS: getBatteryStatus", "Ethereum: setWithdrawalIndex"],
      entries: [],
      appLabelApp: undefined,
      tableApp: undefined,
      logHint: "getBatteryStatus",
      consumedHints: 0,
    });
  });

  it("should list at most 8 candidates when more names match", () => {
    const apps = Object.fromEntries(
      Array.from({ length: 10 }, (_, index) => [
        `App${index}`,
        { e0aa: [{ name: `command${index}`, origin: `hw-app-${index}` }] },
      ]),
    );
    const registry: ApduRegistry = { ...REGISTRY_FIXTURE, apps };
    expect(resolve("e0aa000000", { layer: "unknown", registry }).candidates).toHaveLength(8);
  });

  it("should use the adjacent hint when the app knows no entry for the key", () => {
    expect(
      resolve("e0ff000000", {
        tableApp: "Ethereum",
        hints: ["older", "provideFoo"],
        adjacentHint: "provideFoo",
      }),
    ).toEqual({
      name: "provideFoo",
      source: "log",
      candidates: [],
      entries: [],
      consumedHints: 2,
    });
  });

  it("should stay generic and report the hint when the key is unknown outside an app", () => {
    expect(resolve("e0ff000000", { layer: "os", adjacentHint: "provideFoo" })).toMatchObject({
      name: "CLA e0 INS ff",
      source: "generic",
      logHint: "provideFoo",
    });
  });

  it("should stay generic without a hint when the key is unknown", () => {
    expect(resolve("e0ff000000", { tableApp: "Ethereum" })).toEqual({
      name: "CLA e0 INS ff",
      source: "generic",
      candidates: [],
      entries: [],
      logHint: undefined,
      consumedHints: 0,
    });
  });
});

describe("describeStatus", () => {
  const ethKitEntry: ApduCommandEntry = { name: "getAppConfiguration", origin: ETH_KIT_ORIGIN };
  const openAppEntry = REGISTRY_FIXTURE.dashboard.e0d8[0];
  const cosmosEntries = REGISTRY_FIXTURE.apps.Cosmos["5502"];

  function statusOf(statusWord: string | undefined, overrides: object = {}) {
    return describeStatus({ statusWord, entries: [], registry: REGISTRY_FIXTURE, ...overrides });
  }

  it("should report no response when there is no status word", () => {
    expect(statusOf(undefined)).toEqual({
      outcome: "no-response",
      label: "No response",
      details: [],
    });
  });

  it("should report the transport error when the request failed", () => {
    expect(statusOf(undefined, { transportError: "SendApduTimeoutError" })).toEqual({
      outcome: "no-response",
      label: "SendApduTimeoutError",
      details: [{ message: "SendApduTimeoutError", sources: [] }],
    });
  });

  it("should report OK when the status is 9000", () => {
    expect(statusOf("9000")).toEqual({ outcome: "ok", label: "OK", details: [] });
  });

  it("should report an error with the kit message when a 9000 carries a kit error", () => {
    expect(
      statusOf("9000", {
        kitResult: { status: "ERROR", tag: "InvalidResponseFormatError", message: "Bad format" },
      }),
    ).toEqual({
      outcome: "error",
      label: "Bad format",
      details: [{ message: "Bad format", sources: ["InvalidResponseFormatError"] }],
    });
  });

  it("should name the kit result as the source when the kit error has no tag", () => {
    expect(
      statusOf("9000", { kitResult: { status: "ERROR", message: "Bad format" } }).details,
    ).toEqual([{ message: "Bad format", sources: ["kit result"] }]);
  });

  it("should report an unknown status when a 9000 kit error has no message", () => {
    expect(statusOf("9000", { kitResult: { status: "ERROR", tag: "X" } })).toEqual({
      outcome: "error",
      label: "Unknown status",
      details: [],
    });
  });

  it("should ignore a kit success when the status is 9000", () => {
    expect(statusOf("9000", { kitResult: { status: "SUCCESS", data: {} } }).outcome).toBe("ok");
  });

  it("should prefer the kit message when its error code matches the status word", () => {
    expect(
      statusOf("6985", {
        kitResult: {
          status: "ERROR",
          tag: "EthAppCommandError",
          errorCode: "6985",
          message: "Rejected by the user",
        },
      }),
    ).toEqual({
      outcome: "rejected",
      label: "Rejected by the user",
      details: [
        { message: "Rejected by the user", sources: ["EthAppCommandError"] },
        {
          message: "Condition of use not satisfied (denied by the user?)",
          sources: ["hw-transport"],
        },
      ],
    });
  });

  it("should ignore the kit message when its error code differs from the status word", () => {
    expect(
      statusOf("6a80", { kitResult: { status: "ERROR", errorCode: "6985", message: "Other" } })
        .label,
    ).toBe("Incorrect data");
  });

  it("should read the command status messages when the entry has some", () => {
    expect(statusOf("6807", { entries: [openAppEntry] })).toEqual({
      outcome: "app-missing",
      label: "Unknown application name",
      details: [
        { message: "Unknown application name", sources: [DMK_ORIGIN] },
        { message: "Unknown application", sources: ["hw-transport"] },
      ],
    });
  });

  it("should read the origin status messages when the entry origin has some", () => {
    expect(statusOf("6a80", { entries: [ethKitEntry] })).toEqual({
      outcome: "error",
      label: "Invalid data received",
      details: [
        { message: "Invalid data received", sources: [ETH_KIT_ORIGIN] },
        { message: "Incorrect data", sources: ["hw-transport"] },
      ],
    });
  });

  it("should read the status messages of every source serving the app", () => {
    expect(statusOf("6986", { entries: [cosmosEntries[0]], tableApp: "Cosmos" })).toEqual({
      outcome: "rejected",
      label: "Command not allowed",
      details: [
        { message: "Command not allowed", sources: [COSMOS_KIT_ORIGIN] },
        { message: "Cancel", sources: [COSMOS_LEGACY_ORIGIN] },
      ],
    });
  });

  it("should list each label once when several levels give the same one", () => {
    expect(statusOf("6986", { entries: cosmosEntries, tableApp: "Cosmos" }).details).toEqual([
      { message: "Command not allowed", sources: [COSMOS_KIT_ORIGIN] },
      { message: "Cancel", sources: [COSMOS_LEGACY_ORIGIN] },
    ]);
  });

  it("should merge sources when several levels give the same message", () => {
    expect(
      statusOf("5515", {
        kitResult: {
          status: "ERROR",
          tag: "DeviceLockedError",
          errorCode: "5515",
          message: "Device is locked.",
        },
      }).details,
    ).toEqual([{ message: "Device is locked.", sources: ["DeviceLockedError", "DMK global"] }]);
  });

  it("should use the DMK global message when the status is global", () => {
    expect(statusOf("5515")).toEqual({
      outcome: "locked",
      label: "Device is locked.",
      details: [{ message: "Device is locked.", sources: ["DMK global"] }],
    });
  });

  it("should map the outcome from the status word when it is known", () => {
    expect(statusOf("5501").outcome).toBe("rejected");
    expect(statusOf("6d00").outcome).toBe("unsupported");
    expect(statusOf("6e00").outcome).toBe("unsupported");
  });

  it("should detect a rejection through the generic label when the status is 6985", () => {
    expect(statusOf("6985").outcome).toBe("rejected");
  });

  it("should report an unknown status when no table knows the status word", () => {
    expect(statusOf("6f00")).toEqual({ outcome: "error", label: "Unknown status", details: [] });
  });

  it("should skip unknown origins when an entry comes from a source without messages", () => {
    expect(
      statusOf("6a80", { entries: [{ name: "listApps", origin: BOLOS_LEGACY_ORIGIN }] }).label,
    ).toBe("Incorrect data");
  });
});
