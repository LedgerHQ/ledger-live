import { parseApdu, parseResponse } from "./apdu";
import { appAndVersionResponse, openAppApdu } from "./fixtures/logBuilders";
import {
  formatExchangeSentence,
  formatGroupSentence,
  formatGroupTitle,
  formatTime,
  groupExchanges,
  pluralize,
  toApdusFile,
  toTextHref,
  toTranslatedText,
} from "./grouping";
import type { DecodedExchange, RawExchange } from "./types";

let nextId = 0;

function exchange(
  raw: Partial<RawExchange>,
  overrides: Partial<DecodedExchange> = {},
): DecodedExchange {
  nextId += 1;
  const fullRaw: RawExchange = {
    id: `x${nextId}`,
    channel: "session:s1",
    logIndices: [nextId],
    ...raw,
  };
  return {
    raw: fullRaw,
    apdu: fullRaw.request === undefined ? undefined : parseApdu(fullRaw.request),
    response: fullRaw.response === undefined ? undefined : parseResponse(fullRaw.response),
    openApp: { name: "Ethereum", certainty: "observed" },
    appEvidence: "tracked",
    layer: "app",
    appLabel: "Ethereum",
    name: "signTransaction",
    nameSource: "registry",
    candidates: [],
    entries: [],
    outcome: "ok",
    statusLabel: "OK",
    statusDetails: [],
    sentence: "",
    ...overrides,
  };
}

const rejected: Partial<DecodedExchange> = {
  outcome: "rejected",
  statusLabel: "Condition of use not satisfied (denied by the user?)",
};

describe("pluralize", () => {
  it("should keep the noun singular when the count is 1", () => {
    expect(pluralize(1, "exchange")).toBe("1 exchange");
  });

  it("should add an s when the count is not 1", () => {
    expect(pluralize(0, "group")).toBe("0 groups");
  });
});

describe("formatTime", () => {
  it("should format the time of day in UTC with milliseconds", () => {
    expect(formatTime(Date.UTC(2026, 10, 24, 9, 5, 7, 42))).toBe("09:05:07.042");
  });
});

describe("formatExchangeSentence", () => {
  it("should describe a rejected chunk with its position and status word", () => {
    expect(
      formatExchangeSentence(
        exchange(
          { request: "e004800003aabbcc", response: "6985" },
          { ...rejected, chunk: { index: 2, total: 3 } },
        ),
      ),
    ).toBe("Ethereum · signTransaction (chunk 2/3) → Rejected on device (6985)");
  });

  it("should name the opened app when openApp runs on the dashboard", () => {
    expect(
      formatExchangeSentence(
        exchange(
          { request: openAppApdu("Ethereum"), response: "9000" },
          { appLabel: "OS", layer: "os", name: "openApp" },
        ),
      ),
    ).toBe("OS · openApp(Ethereum) → OK");
  });

  it("should not add the app detail when E0 D8 runs inside an app", () => {
    expect(
      formatExchangeSentence(
        exchange({ request: openAppApdu("Ethereum"), response: "9000" }, { name: "custom" }),
      ),
    ).toBe("Ethereum · custom → OK");
  });

  it("should add the app and version when getAppAndVersion succeeds", () => {
    expect(
      formatExchangeSentence(
        exchange(
          { request: "b001000000", response: appAndVersionResponse("Ethereum", "1.13.0") },
          { appLabel: "OS", layer: "os", name: "getAppAndVersion" },
        ),
      ),
    ).toBe("OS · getAppAndVersion → OK (Ethereum 1.13.0)");
  });

  it("should not add a version when the getAppAndVersion response cannot be read", () => {
    expect(
      formatExchangeSentence(
        exchange(
          { request: "b001000000", response: "029000" },
          { appLabel: "OS", layer: "os", name: "getAppAndVersion" },
        ),
      ),
    ).toBe("OS · getAppAndVersion → OK");
  });

  it("should not add a version when getAppAndVersion has no response", () => {
    expect(
      formatExchangeSentence(
        exchange(
          { request: "b001000000" },
          { appLabel: "OS", layer: "os", name: "getAppAndVersion" },
        ),
      ),
    ).toBe("OS · getAppAndVersion → OK");
  });

  it("should use the status label when the outcome is an error", () => {
    expect(
      formatExchangeSentence(
        exchange(
          { request: "e0040000", response: "6a80" },
          { outcome: "error", statusLabel: "Incorrect data" },
        ),
      ),
    ).toBe("Ethereum · signTransaction → Incorrect data (6a80)");
  });

  it("should use the outcome text when the outcome is known", () => {
    expect(
      formatExchangeSentence(
        exchange({ request: "e0040000", response: "5515" }, { outcome: "locked" }),
      ),
    ).toBe("Ethereum · signTransaction → Device locked (5515)");
  });

  it("should omit the status word when the request got no response", () => {
    expect(
      formatExchangeSentence(exchange({ request: "e0040000" }, { outcome: "no-response" })),
    ).toBe("Ethereum · signTransaction → No response");
  });
});

describe("groupExchanges", () => {
  it("should group chunks and close the group on the failing last chunk", () => {
    const groups = groupExchanges([
      exchange({ request: "e0040000050102030405", response: "9000" }),
      exchange({ request: "e004800003aabbcc", response: "9000" }),
      exchange({ request: "e004800002ddee", response: "6985" }, rejected),
      exchange({ request: "e004000000", response: "9000" }),
    ]);
    expect(groups.map(group => [group.kind, group.sentence, group.outcome])).toEqual([
      ["chunks", "Ethereum · signTransaction (3 chunks) → Rejected on device (6985)", "rejected"],
      ["single", "Ethereum · signTransaction → OK", "ok"],
    ]);
    expect(groups[0].items.map(item => item.sentence)).toEqual([
      "Ethereum · signTransaction (chunk 1/3) → OK",
      "Ethereum · signTransaction (chunk 2/3) → OK",
      "Ethereum · signTransaction (chunk 3/3) → Rejected on device (6985)",
    ]);
    expect(groups[0].id).toBe(`g:${groups[0].items[0].raw.id}`);
  });

  it("should collapse identical exchanges into a repeat when requests and responses match", () => {
    const osOverrides: Partial<DecodedExchange> = {
      appLabel: "OS",
      layer: "os",
      name: "getAppAndVersion",
    };
    const response = appAndVersionResponse("Ethereum", "1.13.0");
    const [group] = groupExchanges([
      exchange({ request: "b001000000", response }, osOverrides),
      exchange({ request: "b001000000", response }, osOverrides),
      exchange({ request: "b001000000", response }, osOverrides),
    ]);
    expect(group.kind).toBe("repeat");
    expect(group.sentence).toBe("OS · getAppAndVersion ×3 → OK (Ethereum 1.13.0)");
    expect(group.items.every(item => item.chunk === undefined)).toBe(true);
  });

  it("should report repeated calls that share P1 and P2 as a series, not as chunks", () => {
    const getAddress = (index: number) =>
      exchange(
        {
          request: `e002000015058000002c8000003c80000000000000000000000${index}`,
          response: "9000",
        },
        { name: "getAddress" },
      );
    const [group] = groupExchanges([getAddress(0), getAddress(1), getAddress(2)]);
    expect(group.kind).toBe("series");
    expect(group.sentence).toBe("Ethereum · getAddress ×3 (different requests) → OK");
    expect(group.items.map(item => [item.chunk, item.sentence])).toEqual([
      [undefined, "Ethereum · getAddress → OK"],
      [undefined, "Ethereum · getAddress → OK"],
      [undefined, "Ethereum · getAddress → OK"],
    ]);
  });

  it("should report identical requests with different responses as a series", () => {
    const [group] = groupExchanges([
      exchange({ request: "e006000000", response: "01029000" }, { name: "getAppConfiguration" }),
      exchange({ request: "e006000000", response: "01039000" }, { name: "getAppConfiguration" }),
    ]);
    expect(group.kind).toBe("series");
    expect(group.sentence).toBe("Ethereum · getAppConfiguration ×2 (different responses) → OK");
  });

  it("should give responses without a request one kind of their own", () => {
    const [group] = groupExchanges([
      exchange({ response: "019000" }, { name: "unknown request" }),
      exchange({ response: "029000" }, { name: "unknown request" }),
    ]);
    expect(group.kind).toBe("series");
  });

  it("should break a group when the next exchange runs on another channel", () => {
    const groups = groupExchanges([
      exchange({ request: "e0040000", response: "9000" }),
      exchange({ request: "e0040000", response: "9000", channel: "session:s2" }),
    ]);
    expect(groups.map(group => group.kind)).toEqual(["single", "single"]);
  });

  it("should break a group when the key, the name or the app label differs", () => {
    const groups = groupExchanges([
      exchange({ request: "e0040000", response: "9000" }),
      exchange({ request: "e0060000", response: "9000" }),
      exchange({ request: "e0060000", response: "9000" }, { name: "other" }),
      exchange({ request: "e0060000", response: "9000" }, { name: "other", appLabel: "Solana" }),
    ]);
    expect(groups).toHaveLength(4);
  });

  it("should return no group when there is no exchange", () => {
    expect(groupExchanges([])).toEqual([]);
  });
});

describe("formatGroupSentence", () => {
  it("should reuse the exchange sentence when the group is single", () => {
    const item = exchange({ request: "e0040000", response: "9000" });
    expect(formatGroupSentence({ kind: "single", items: [item] })).toBe(
      "Ethereum · signTransaction → OK",
    );
  });
});

describe("formatGroupTitle", () => {
  it("should drop the app label of a single exchange", () => {
    const item = exchange({ request: "e0040000", response: "9000" });
    expect(formatGroupTitle({ kind: "single", items: [item] })).toBe("signTransaction → OK");
  });

  it("should drop the app label of a repeated group and keep its count and last outcome", () => {
    const items = [
      exchange({ request: "e0040000", response: "9000" }),
      exchange({ request: "e0040000", response: "9000" }),
    ];
    expect(formatGroupTitle({ kind: "repeat", items })).toBe("signTransaction ×2 → OK");
    expect(formatGroupSentence({ kind: "repeat", items })).toBe(
      "Ethereum · signTransaction ×2 → OK",
    );
  });
});

describe("exports", () => {
  const groups = groupExchanges([
    exchange({ request: "e0040000", response: "9000", time: Date.UTC(2026, 0, 1, 12, 0, 0, 5) }),
    exchange({ request: "e0060000" }, { name: "getAppConfiguration", outcome: "no-response" }),
    exchange({ response: "6985" }, { ...rejected, name: "unknown request" }),
  ]);

  it("should write one line per exchange with its UTC time when it has one", () => {
    expect(toTranslatedText(groups)).toBe(
      [
        "12:00:00.005  Ethereum · signTransaction → OK",
        "Ethereum · getAppConfiguration → No response",
        "Ethereum · unknown request → Rejected on device (6985)",
      ].join("\n"),
    );
  });

  it("should write the request and response lines when building the .apdus file", () => {
    expect(toApdusFile(groups.flatMap(group => group.items))).toBe(
      ["=> e0040000", "<= 9000", "=> e0060000", "<= 6985"].join("\n"),
    );
  });

  it("should percent-encode the text when building a data URL", () => {
    const text = "OS · openApp(Ethereum) → OK";
    const href = toTextHref(text);
    expect(href).toBe(`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`);
    expect(decodeURIComponent(href.slice("data:text/plain;charset=utf-8,".length))).toBe(text);
  });
});
