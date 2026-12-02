import { decodeApduLogs } from "./decode";
import {
  actionInput,
  asDesktopExport,
  asMobileExport,
  asOldestFirstExport,
  appAndVersionResponse,
  commandSuccess,
  dmkLine,
  INTENT_QUEUE_TAG,
  legacyApdu,
  sendCommand,
  sentApdu,
  type LogLine,
} from "./fixtures/logBuilders";
import { DECODE_DEPS_FIXTURE } from "./fixtures/registryFixture";
import {
  androidRnHid,
  desktopEthereumSignRejected,
  legacyHttpProxy,
  mixedTransports,
  mobileSolanaSendCommandInApp,
  preDataDmkTextOnly,
  swapExchangeLibrary,
  transportTimeout,
  truncatedStart,
} from "./fixtures/scenarios";
import type { ApduSourceLog } from "./types";

type Expectation = { mode: string; sentences: string[]; notices: string[] };

const SCENARIOS: Array<[string, LogLine[], Expectation]> = [
  [
    "an Ethereum signature rejected on the device",
    desktopEthereumSignRejected,
    {
      mode: "structured",
      sentences: [
        "OS · getAppAndVersion ×2 → OK (BOLOS 1.1.0)",
        "OS · openApp(Ethereum) → OK",
        "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
        "Ethereum · getAppConfiguration → OK",
        "Ethereum · signTransaction (3 chunks) → Rejected on device (6985)",
      ],
      notices: [],
    },
  ],
  [
    "a Solana command sent in app",
    mobileSolanaSendCommandInApp,
    {
      mode: "structured",
      sentences: ["OS · getAppAndVersion → OK (Solana 1.4.0)", "Solana · getAppConfiguration → OK"],
      notices: [],
    },
  ],
  [
    "an Android RN-HID export without transport lines",
    androidRnHid,
    {
      mode: "structured",
      sentences: ["OS · getAppAndVersion → OK (Ethereum 1.13.0)", "Ethereum · getAddress → OK"],
      notices: [],
    },
  ],
  [
    "the legacy HTTP proxy on Litecoin",
    legacyHttpProxy,
    {
      mode: "legacy",
      sentences: [
        "OS · getAppAndVersion → OK (Litecoin 2.4.1)",
        "Litecoin · getWalletPublicKey → OK",
        "OS · getAppAndVersion → OK (Litecoin 2.4.1)",
      ],
      notices: [],
    },
  ],
  [
    "an older DMK export without payloads",
    preDataDmkTextOnly,
    {
      mode: "text",
      sentences: [
        "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
        "Ethereum · getAppConfiguration → OK",
      ],
      notices: ["Older log format: rebuilt from text lines without session ids"],
    },
  ],
  [
    "an export that starts in the middle of a flow",
    truncatedStart,
    {
      mode: "structured",
      sentences: [
        "Ethereum? · signTransaction ×2 (different requests) → OK",
        "Unknown app · CLA e0 INS 10 → OK",
        "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
        "Ethereum · getAppConfiguration → OK",
      ],
      notices: ["3 exchanges ran before any app was identified; their names are guesses"],
    },
  ],
  [
    "a transport timeout",
    transportTimeout,
    {
      mode: "structured",
      sentences: [
        "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
        "Ethereum · getAppConfiguration → No response",
        "Ethereum · getAddress → No response",
      ],
      notices: ["2 requests got no response"],
    },
  ],
  [
    "a swap signed through the Exchange library",
    swapExchangeLibrary,
    {
      mode: "structured",
      sentences: [
        "OS · getAppAndVersion → OK (Exchange 4.0.0)",
        "Exchange · startNewTransaction → OK",
        "Exchange · signCoinTransaction → OK",
        "OS · getAppAndVersion → OK (Exchange 4.0.0)",
        "Solana (via Exchange) · signTransaction → OK",
        "Solana? (via Exchange) · getPubkey → OK",
      ],
      notices: [],
    },
  ],
  [
    "legacy and DMK transports in one export",
    mixedTransports,
    {
      mode: "mixed",
      sentences: [
        "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
        "Ethereum? · getAppConfiguration → OK",
      ],
      notices: ["This export mixes legacy and DMK transports"],
    },
  ],
];

const EXPORTS: Array<[string, (lines: readonly LogLine[]) => ApduSourceLog[]]> = [
  ["desktop", asDesktopExport],
  ["mobile", asMobileExport],
];

function decode(lines: readonly LogLine[]) {
  return decodeApduLogs(asOldestFirstExport(lines), DECODE_DEPS_FIXTURE);
}

describe("decodeApduLogs", () => {
  describe.each(EXPORTS)("from a %s export", (_exportName, toExport) => {
    it.each(SCENARIOS)("should translate %s", (_name, lines, expected) => {
      const decoded = decodeApduLogs(toExport(lines), DECODE_DEPS_FIXTURE);
      expect({
        mode: decoded.mode,
        sentences: decoded.groups.map(group => group.sentence),
        notices: decoded.notices,
      }).toEqual(expected);
    });
  });

  it("should give the same groups when the file is oldest first", () => {
    expect(decode(androidRnHid).groups.map(group => group.sentence)).toEqual([
      "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
      "Ethereum · getAddress → OK",
    ]);
  });

  it("should attach the kit result only to the exchange right before it", () => {
    const { exchanges } = decode(desktopEthereumSignRejected);
    const lastChunk = exchanges[exchanges.length - 1];
    expect(lastChunk.kitResult).toEqual({
      status: "ERROR",
      tag: "EthAppCommandError",
      errorCode: "6985",
      message: "Condition of use not satisfied (denied by the user?)",
    });
    expect(exchanges.slice(-3, -1).map(exchange => exchange.kitResult)).toEqual([
      undefined,
      undefined,
    ]);
    expect(lastChunk.statusDetails).toEqual([
      {
        message: "Condition of use not satisfied (denied by the user?)",
        sources: ["EthAppCommandError", "hw-transport"],
      },
    ]);
  });

  it("should mark the app as tracked when it comes from a kit tag or an observed app", () => {
    const { exchanges } = decode(desktopEthereumSignRejected);
    expect(exchanges.map(exchange => [exchange.layer, exchange.appEvidence])).toEqual([
      ["os", "inferred"],
      ["os", "tracked"],
      ["os", "tracked"],
      ["os", "inferred"],
      ["app", "tracked"],
      ["app", "tracked"],
      ["app", "tracked"],
      ["app", "tracked"],
    ]);
  });

  it("should mark the app as inferred when it was guessed or assumed", () => {
    expect(decode(truncatedStart).exchanges.map(exchange => exchange.appEvidence)).toEqual([
      "inferred",
      "inferred",
      "inferred",
      "inferred",
      "tracked",
    ]);
    expect(decode(mixedTransports).exchanges[1]).toMatchObject({
      appEvidence: "inferred",
      openApp: { name: "Ethereum", certainty: "assumed" },
      tableApp: "Ethereum",
    });
  });

  it("should use the device action app when no app was observed yet", () => {
    const { exchanges } = decode([
      actionInput("[SendCommandInAppDeviceAction]", {
        appName: "Solana",
        command: { name: "getAppConfiguration" },
      }),
      ...sentApdu("s1", "e006000000", "9000"),
    ]);
    expect(exchanges[0]).toMatchObject({
      sentence: "Solana · getAppConfiguration → OK",
      nameSource: "log",
      appEvidence: "inferred",
      tableApp: "Solana",
    });
  });

  it("should keep the device action app when a kit tag adds its own app", () => {
    const { exchanges } = decode([
      actionInput("[SendCommandInAppDeviceAction]", { appName: "Solana" }),
      actionInput("[SignerEth] [Action]", {}),
      ...sentApdu("s1", "e006000000", "9000"),
    ]);
    expect(exchanges[0].sentence).toBe("Ethereum · getAppConfiguration → OK");
  });

  it("should rank the observed app above a kit tag that names another app", () => {
    const { exchanges } = decode([
      ...sentApdu("s1", "b001000000", appAndVersionResponse("Solana", "1.4.0")),
      dmkLine("[SignerEth] [Task]", "stale kit line"),
      ...sentApdu("s1", "e006000000", "9000"),
    ]);
    expect(exchanges[1]).toMatchObject({
      sentence: "Solana · getAppConfiguration → OK",
      appEvidence: "tracked",
      tableApp: "Solana",
    });
  });

  it("should drop the kit context of a cancelled intent once another app is observed", () => {
    const { exchanges } = decode([
      actionInput("[SignerSolana] [SignTransactionDeviceAction]", {}),
      ...sentApdu("s1", "b001000000", appAndVersionResponse("Solana", "1.4.0")),
      dmkLine(INTENT_QUEUE_TAG, "Cancelling intent"),
      ...sentApdu("s2", "b001000000", appAndVersionResponse("Exchange", "4.0.0")),
      ...sentApdu("s2", "e003000000", "aabb9000"),
    ]);
    expect(exchanges[2]).toMatchObject({
      sentence: "Exchange · startNewTransaction → OK",
      appEvidence: "tracked",
      tableApp: "Exchange",
      openApp: { name: "Exchange", certainty: "observed" },
    });
  });

  it("should drop a device action app that another observed app contradicts", () => {
    const { exchanges } = decode([
      actionInput("[SendCommandInAppDeviceAction]", { appName: "Solana" }),
      ...sentApdu("s1", "b001000000", appAndVersionResponse("Exchange", "4.0.0")),
      ...sentApdu("s1", "e00a000000", "9000"),
      ...sentApdu("s1", "e0ff000000", "9000"),
    ]);
    expect(exchanges[2]).toMatchObject({
      sentence: "Unknown app · CLA e0 INS ff → OK",
      openApp: { name: "Exchange", library: "Exchange", certainty: "observed" },
      tableApp: undefined,
    });
  });

  it("should not report account discovery as one chunked command", () => {
    const path = (index: number) =>
      ["05", "8000002c", "8000003c", "80000000", "00000000", `0000000${index}`].join("");
    const { groups } = decode([
      ...sentApdu("s1", "b001000000", appAndVersionResponse("Ethereum", "1.13.0")),
      ...[0, 1, 2].flatMap(index => sentApdu("s1", `e002000015${path(index)}`, "41049000")),
    ]);
    expect(groups.map(group => [group.kind, group.sentence])).toEqual([
      ["single", "OS · getAppAndVersion → OK (Ethereum 1.13.0)"],
      ["series", "Ethereum · getAddress ×3 (different requests) → OK"],
    ]);
  });

  it("should take the table app from a hint when the app is unknown", () => {
    const { exchanges } = decode([
      sendCommand("getAddress"),
      ...sentApdu("s1", "e002000000", "9000"),
    ]);
    expect(exchanges[0]).toMatchObject({
      sentence: "Ethereum · getAddress → OK",
      tableApp: "Ethereum",
      layer: "unknown",
    });
  });

  it("should name a response without request as an unknown request", () => {
    expect(decode([legacyApdu("<= 6985")]).groups.map(group => group.sentence)).toEqual([
      "Unknown app · unknown request → Rejected on device (6985)",
    ]);
  });

  it("should ignore a result when no exchange precedes it", () => {
    const { exchanges } = decode([
      commandSuccess({ ignored: true }),
      ...sentApdu("s1", "b001000000", "9000"),
      commandSuccess({ first: true }),
      commandSuccess({ second: true }),
    ]);
    expect(exchanges.map(exchange => exchange.kitResult)).toEqual([
      { status: "SUCCESS", data: { first: true } },
    ]);
  });

  it("should count one exchange in the singular when one ran before any app", () => {
    expect(decode([...sentApdu("s1", "e0ff000000", "9000")]).notices).toEqual([
      "1 exchange ran before any app was identified; their names are guesses",
    ]);
  });

  it("should return empty results when the logs carry no exchange", () => {
    expect(decodeApduLogs([], DECODE_DEPS_FIXTURE)).toEqual({
      mode: "empty",
      exchanges: [],
      groups: [],
      notices: [],
    });
  });
});
