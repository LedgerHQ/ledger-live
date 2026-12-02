import {
  actionInput,
  asDesktopExport,
  asMobileExport,
  asOldestFirstExport,
  BASE_TIME,
  commandError,
  commandFailure,
  commandSuccess,
  dmkLine,
  intentCompleted,
  legacyApdu,
  liveDmkLoggerLine,
  SESSION_TAG,
  sendCommand,
  sentApdu,
  structuredExchange,
  textReceived,
  transportReceived,
  transportSent,
  willSend,
  type LogLine,
} from "./fixtures/logBuilders";
import { REGISTRY_FIXTURE } from "./fixtures/registryFixture";
import { isDmkLog, normalizeLogs, toChronological } from "./normalize";
import type { ApduSourceLog, LogEvent, RawExchange } from "./types";

function atIndex(lines: readonly LogLine[]): ApduSourceLog[] {
  return lines.map((line, index) => ({ index, ...line }));
}

function normalize(lines: readonly LogLine[]) {
  return normalizeLogs(atIndex(lines), REGISTRY_FIXTURE);
}

function exchangesOf(events: readonly LogEvent[]): RawExchange[] {
  return events.flatMap(event => (event.kind === "exchange" ? [event.exchange] : []));
}

function pairsOf(events: readonly LogEvent[]) {
  return exchangesOf(events).map(({ request, response }) => ({ request, response }));
}

const B001 = "b001000000";
const E006 = "e006000000";

describe("isDmkLog", () => {
  it("should accept DMK tagged types when the type starts with DMK", () => {
    expect(isDmkLog({ type: "DMK[DeviceSession]" })).toBe(true);
  });

  it("should accept the legacy logger type when the type is live-dmk-logger", () => {
    expect(isDmkLog({ type: "live-dmk-logger" })).toBe(true);
  });

  it("should reject other types when the type is not a DMK one", () => {
    expect(isDmkLog({ type: "apdu" })).toBe(false);
  });

  it("should reject non-string types when the type is missing or not a string", () => {
    expect(isDmkLog({})).toBe(false);
    expect(isDmkLog({ type: 3 })).toBe(false);
  });
});

describe("toChronological", () => {
  const lines = [sendCommand("first"), sendCommand("second"), sendCommand("third")];
  const messagesOf = (logs: readonly ApduSourceLog[]) => logs.map(log => log.message);
  const oldestFirst = ["[sendCommand] first", "[sendCommand] second", "[sendCommand] third"];

  it("should reverse a mobile export when ids decrease", () => {
    expect(messagesOf(toChronological(asMobileExport(lines)))).toEqual(oldestFirst);
  });

  it("should reverse a desktop export when timestamps decrease", () => {
    expect(messagesOf(toChronological(asDesktopExport(lines)))).toEqual(oldestFirst);
  });

  it("should keep an oldest-first file when timestamps increase", () => {
    expect(messagesOf(toChronological(asOldestFirstExport(lines)))).toEqual(oldestFirst);
  });

  it("should keep the order when numeric ids increase", () => {
    const logs = [
      { index: 0, id: 1, message: "a" },
      { index: 1, id: 2, message: "b" },
    ];
    expect(messagesOf(toChronological(logs))).toEqual(["a", "b"]);
  });

  it("should fall back to the DMK timestamp when ids and dates are unusable", () => {
    const logs = [
      { index: 0, id: Number.NaN, timestamp: "not a date", data: { timestamp: 1 }, message: "a" },
      { index: 1, id: "x", timestamp: "not a date", data: { timestamp: 2 }, message: "b" },
    ];
    expect(messagesOf(toChronological(logs))).toEqual(["a", "b"]);
  });

  it("should treat the file as newest first when no order key differs", () => {
    const logs = [
      { index: 0, message: "a" },
      { index: 1, message: "b" },
    ];
    expect(messagesOf(toChronological(logs))).toEqual(["b", "a"]);
  });

  it("should return a copy when the file has fewer than 2 entries", () => {
    const logs = [{ index: 0, message: "a" }];
    const result = toChronological(logs);
    expect(result).toEqual(logs);
    expect(result).not.toBe(logs);
  });

  it("should never mutate the input when it reverses", () => {
    const logs = asMobileExport(lines);
    const before = [...logs];
    toChronological(logs);
    expect(logs).toEqual(before);
  });
});

describe("normalizeLogs", () => {
  it("should return empty mode when the logs carry no exchange", () => {
    expect(normalize([sendCommand("getAppAndVersion"), { type: "network", message: "x" }])).toEqual(
      {
        events: [{ kind: "hint", name: "getAppAndVersion", logIndex: 0 }],
        mode: "empty",
      },
    );
  });

  it("should rebuild exchanges from structured payloads when both exporters nest them", () => {
    const lines = [...sentApdu("s1", B001, "9000")];
    const expected = {
      id: "x1",
      channel: "session:s1",
      sessionId: "s1",
      request: B001,
      response: "9000",
      time: BASE_TIME,
    };
    const desktop = normalizeLogs(toChronological(asDesktopExport(lines)), REGISTRY_FIXTURE);
    const mobile = normalizeLogs(toChronological(asMobileExport(lines)), REGISTRY_FIXTURE);
    expect(desktop.mode).toBe("structured");
    expect(exchangesOf(desktop.events)).toEqual([{ ...expected, logIndices: [1, 0] }]);
    expect(exchangesOf(mobile.events)).toEqual([{ ...expected, logIndices: [1, 0] }]);
  });

  it("should drop transport copies when the file has structured payloads", () => {
    const { events } = normalize([
      willSend(B001),
      transportSent(B001),
      transportReceived("9000"),
      structuredExchange("s1", B001, "9000"),
    ]);
    expect(exchangesOf(events)).toEqual([
      expect.objectContaining({ request: B001, response: "9000", logIndices: [0, 3] }),
    ]);
  });

  it("should match pending requests by hex when two sessions interleave", () => {
    const { events } = normalize([
      willSend(B001),
      willSend(E006),
      structuredExchange("s2", E006, "9000"),
      structuredExchange("s1", B001, "6985"),
    ]);
    expect(exchangesOf(events)).toEqual([
      expect.objectContaining({ channel: "session:s2", request: E006, logIndices: [1, 2] }),
      expect.objectContaining({ channel: "session:s1", request: B001, logIndices: [0, 3] }),
    ]);
  });

  it("should keep a structured exchange when no request line preceded it", () => {
    const { events } = normalizeLogs(
      asOldestFirstExport([structuredExchange("s1", B001, "9000")]),
      REGISTRY_FIXTURE,
    );
    expect(exchangesOf(events)).toEqual([
      expect.objectContaining({ logIndices: [0], time: BASE_TIME }),
    ]);
  });

  it("should ignore structured payloads when their hex or type is invalid", () => {
    const { events } = normalize([
      structuredExchange("s1", B001, "9000"),
      structuredExchange("s1", "zz", "9000"),
      structuredExchange("s1", B001, "90"),
      dmkLine(SESSION_TAG, "[exchange] <= 9000", {
        type: "other",
        sessionId: "s1",
        apdu: B001,
        response: "9000",
      }),
      dmkLine(SESSION_TAG, "[exchange] <= 9000", { type: "apdu-exchange" }),
    ]);
    expect(exchangesOf(events)).toHaveLength(1);
  });

  it("should not enter structured mode when exchange lines only look structured", () => {
    const { mode } = normalize([
      { type: "DMK[DeviceSession]", message: 42 } as unknown as LogLine,
      dmkLine(SESSION_TAG, "[exchange] <= 9000", { type: "other" }),
      textReceived("9000"),
    ]);
    expect(mode).toBe("text");
  });

  it("should emit a no-response exchange with the error tag when sendCommand fails", () => {
    const { events } = normalize([
      ...sentApdu("s1", B001, "9000"),
      willSend(E006),
      commandError({ _tag: "SendApduTimeoutError", message: "Timed out" }),
    ]);
    expect(exchangesOf(events)[1]).toEqual({
      id: "x2",
      channel: "session:s1",
      logIndices: [2, 3],
      time: undefined,
      request: E006,
      transportError: "SendApduTimeoutError",
    });
  });

  it("should use the error message when the error has no tag", () => {
    const { events } = normalize([
      ...sentApdu("s1", B001, "9000"),
      willSend(E006),
      commandError({ message: "Timed out" }),
    ]);
    expect(exchangesOf(events)[1].transportError).toBe("Timed out");
  });

  it("should use a generic transport error when the error carries no detail", () => {
    const { events } = normalize([
      ...sentApdu("s1", B001, "9000"),
      willSend(E006),
      commandError({}),
      willSend(E006),
      commandError("unreadable"),
    ]);
    expect(exchangesOf(events).map(exchange => exchange.transportError)).toEqual([
      undefined,
      "Transport error",
      "Transport error",
    ]);
  });

  it("should ignore a sendCommand error when no request is pending", () => {
    const { events } = normalize([...sentApdu("s1", B001, "9000"), commandError({ _tag: "X" })]);
    expect(exchangesOf(events)).toHaveLength(1);
  });

  it("should place a leftover request at its position when it never got a response", () => {
    const { events } = normalize([
      willSend(E006),
      sendCommand("getAppAndVersion"),
      ...sentApdu("s1", B001, "9000"),
    ]);
    expect(events.map(event => event.kind)).toEqual(["exchange", "hint", "exchange"]);
    expect(events[0]).toEqual({
      kind: "exchange",
      exchange: {
        id: "x1",
        channel: "dmk",
        logIndices: [0],
        time: undefined,
        request: E006,
        transportError: undefined,
      },
    });
  });

  it("should ignore request lines when their hex is invalid", () => {
    expect(normalize([willSend("zz"), structuredExchange("s1", B001, "9000")]).events).toHaveLength(
      1,
    );
  });

  describe("text mode", () => {
    it("should merge the duplicate request and drop the duplicate response when DMK has no payload", () => {
      const { events, mode } = normalize([
        willSend(B001),
        transportSent(B001),
        textReceived("9000"),
        transportReceived("9000"),
      ]);
      expect(mode).toBe("text");
      expect(exchangesOf(events)).toEqual([
        {
          id: "x1",
          channel: "dmk",
          logIndices: [0, 1, 2],
          time: undefined,
          request: B001,
          response: "9000",
        },
      ]);
    });

    it("should close the previous request without response when another request starts", () => {
      const { events } = normalize([willSend(B001), willSend(E006), textReceived("9000")]);
      expect(exchangesOf(events)).toEqual([
        expect.objectContaining({ request: B001, logIndices: [0] }),
        expect.objectContaining({ request: E006, response: "9000" }),
      ]);
    });

    it("should keep a response without request when it differs from the previous one", () => {
      const { events } = normalize([textReceived("6985"), textReceived("9000")]);
      expect(pairsOf(events)).toEqual([{ response: "6985" }, { response: "9000" }]);
      expect(exchangesOf(events).map(exchange => exchange.logIndices)).toEqual([[0], [1]]);
    });

    it("should ignore a response when its hex is invalid", () => {
      expect(pairsOf(normalize([willSend(B001), textReceived("9")]).events)).toEqual([
        { request: B001 },
      ]);
    });

    it("should emit a no-response exchange when sendCommand fails", () => {
      const { events } = normalize([willSend(B001), commandError({ _tag: "DeviceBusyError" })]);
      expect(exchangesOf(events)).toEqual([
        expect.objectContaining({
          request: B001,
          transportError: "DeviceBusyError",
          logIndices: [0, 1],
        }),
      ]);
    });

    it("should ignore a sendCommand error when no request is pending", () => {
      expect(normalize([commandError({ _tag: "DeviceBusyError" })]).events).toEqual([]);
    });

    it("should read the tag from the data when the type is live-dmk-logger", () => {
      const { events } = normalize([
        liveDmkLoggerLine("[SignerSolana] [Action]", "anything"),
        liveDmkLoggerLine(SESSION_TAG, `[will send APDU] ~...> ${B001}`),
        liveDmkLoggerLine(SESSION_TAG, "[exchange] <= 9000"),
      ]);
      expect(events).toEqual([
        { kind: "context", kitApp: "Solana" },
        expect.objectContaining({ kind: "exchange" }),
      ]);
    });

    it("should read no tag when a live-dmk-logger entry has no data", () => {
      expect(normalize([{ type: "live-dmk-logger", message: "Intent completed" }]).events).toEqual([
        { kind: "intentEnd" },
      ]);
    });
  });

  describe("legacy transport", () => {
    it("should pair arrows and alternate bare hex lines when the type is apdu", () => {
      const { events, mode } = normalize([
        legacyApdu(`=> ${B001}`),
        legacyApdu("<= 9000"),
        legacyApdu(E006),
        legacyApdu("6985"),
      ]);
      expect(mode).toBe("legacy");
      expect(exchangesOf(events)).toEqual([
        {
          id: "x1",
          channel: "legacy",
          logIndices: [0, 1],
          time: undefined,
          request: B001,
          response: "9000",
        },
        {
          id: "x2",
          channel: "legacy",
          logIndices: [2, 3],
          time: undefined,
          request: E006,
          response: "6985",
        },
      ]);
    });

    it("should read the time from the timestamp when the line has one", () => {
      const { events } = normalizeLogs(
        asOldestFirstExport([legacyApdu(`=> ${B001}`), legacyApdu("<= 9000")]),
        REGISTRY_FIXTURE,
      );
      expect(exchangesOf(events)[0].time).toBe(BASE_TIME);
    });

    it("should keep a response without request when no request is pending", () => {
      expect(exchangesOf(normalize([legacyApdu("<= 9000")]).events)).toEqual([
        expect.objectContaining({ request: undefined, response: "9000", time: undefined }),
      ]);
    });

    it("should close the previous request without response when another request starts", () => {
      const { events } = normalize([legacyApdu(`=> ${B001}`), legacyApdu(`=> ${E006}`)]);
      expect(pairsOf(events)).toEqual([{ request: B001 }, { request: E006 }]);
    });

    it("should ignore lines when their hex is invalid or the response is too short", () => {
      const { events } = normalize([
        legacyApdu("hello"),
        { type: "apdu", message: 12 } as unknown as LogLine,
        legacyApdu(`=> ${B001}`),
        legacyApdu("<= 90"),
      ]);
      expect(pairsOf(events)).toEqual([{ request: B001 }]);
    });

    it("should report mixed mode when legacy and DMK exchanges coexist", () => {
      expect(
        normalize([
          legacyApdu(`=> ${B001}`),
          legacyApdu("<= 9000"),
          ...sentApdu("s1", E006, "9000"),
        ]).mode,
      ).toBe("mixed");
    });
  });

  describe("hints, results and context", () => {
    it("should emit hints from sendCommand lines when the name is an identifier", () => {
      expect(normalize([sendCommand("getAppAndVersion"), sendCommand("")]).events).toEqual([
        { kind: "hint", name: "getAppAndVersion", logIndex: 0 },
      ]);
    });

    it("should emit results when the result follows its exchange", () => {
      const { events } = normalize([
        ...sentApdu("s1", B001, "9000"),
        commandSuccess({ name: "BOLOS" }),
        ...sentApdu("s1", E006, "6985"),
        commandFailure({ _tag: "EthAppCommandError", errorCode: "6985", message: "Denied" }),
      ]);
      expect(events.filter(event => event.kind === "result")).toEqual([
        { kind: "result", result: { status: "SUCCESS", data: { name: "BOLOS" } } },
        {
          kind: "result",
          result: {
            status: "ERROR",
            tag: "EthAppCommandError",
            errorCode: "6985",
            message: "Denied",
          },
        },
      ]);
    });

    it("should keep a success result when its data was dropped by the export", () => {
      const { events } = normalize([
        ...sentApdu("s1", B001, "9000"),
        dmkLine(SESSION_TAG, "[sendCommand] result", { result: { status: "SUCCESS" } }),
      ]);
      expect(events.filter(event => event.kind === "result")).toEqual([
        { kind: "result", result: { status: "SUCCESS", data: undefined } },
      ]);
    });

    it("should drop a result when a request came after the last exchange", () => {
      const { events } = normalize([
        ...sentApdu("s1", B001, "9000"),
        willSend(E006),
        commandSuccess({ name: "BOLOS" }),
      ]);
      expect(events.some(event => event.kind === "result")).toBe(false);
    });

    it("should ignore a result when its payload is invalid", () => {
      const { events } = normalize([
        ...sentApdu("s1", B001, "9000"),
        dmkLine(SESSION_TAG, "[sendCommand] result", { result: { status: "PENDING" } }),
      ]);
      expect(events.some(event => event.kind === "result")).toBe(false);
    });

    it("should emit the action app and command hint when an XState input is logged", () => {
      expect(
        normalize([
          actionInput("[SendCommandInAppDeviceAction]", {
            appName: "Solana",
            command: { name: "getAppConfiguration" },
          }),
        ]).events,
      ).toEqual([
        { kind: "context", actionApp: "Solana" },
        { kind: "hint", name: "getAppConfiguration", logIndex: 0 },
      ]);
    });

    it("should emit nothing when an XState input has neither app nor command", () => {
      expect(normalize([actionInput("[Action]", { derivationPath: "44'/0'" })]).events).toEqual([]);
    });

    it("should ignore an XState input when its payload is invalid", () => {
      expect(normalize([actionInput("[Action]", "not an object")]).events).toEqual([]);
    });

    it("should emit the kit app when the first tag segment is a known kit prefix", () => {
      expect(normalize([dmkLine("[SignerEth] [GetAddress]", "anything")]).events).toEqual([
        { kind: "context", kitApp: "Ethereum" },
      ]);
    });

    it("should ignore tags when their first segment is not a kit prefix", () => {
      expect(
        normalize([dmkLine("[constructor] [X]", "anything"), dmkLine("no brackets", "anything")])
          .events,
      ).toEqual([]);
    });

    it("should emit an intent end when the intent queue completes", () => {
      expect(normalize([intentCompleted()]).events).toEqual([{ kind: "intentEnd" }]);
    });

    it("should ignore DMK messages when they are not strings", () => {
      expect(
        normalize([{ type: "DMK[DeviceSession]", message: undefined } as unknown as LogLine])
          .events,
      ).toEqual([]);
    });
  });

  it("should take the request time when a structured exchange matches a pending request", () => {
    const { events } = normalizeLogs(
      asOldestFirstExport([
        willSend(B001),
        sendCommand("x"),
        structuredExchange("s1", B001, "9000"),
      ]),
      REGISTRY_FIXTURE,
    );
    expect(exchangesOf(events)[0].time).toBe(BASE_TIME);
  });
});
