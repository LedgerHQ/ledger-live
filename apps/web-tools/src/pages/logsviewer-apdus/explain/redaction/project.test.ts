import type { DecodedExchange, ExchangeGroup, ExchangeGroupKind } from "../../types";
import {
  FIXTURE_REGISTRY,
  H,
  SECRET_EXTRA,
  apdu,
  asciiBytes,
  deepFreeze,
  describeNode,
  exchange,
  group,
  hex,
  lengthValue,
  ok,
  pathBytes,
  patternBytes,
  single,
  type ExchangeSpec,
} from "../../fixtures/redaction";
import { projectSelection } from "./project";

type Json = Record<string, unknown>;

const project = (groups: readonly ExchangeGroup[], deviceModelId?: string | null) =>
  projectSelection({ groups, registry: FIXTURE_REGISTRY, deviceModelId });

const rootOf = (groups: readonly ExchangeGroup[], deviceModelId?: string | null) =>
  describeNode(project(groups, deviceModelId).root) as Json;

const itemsOf = (groups: readonly ExchangeGroup[]) => rootOf(groups).items as Json[];

const exchangeOf = (spec: ExchangeSpec) => itemsOf([single(spec)])[0].exchange as Json;

const ETH_PATH = pathBytes([H(44), H(60), H(7), 0, 123]);
const GET_ADDRESS = apdu(0xe0, 0x02, 0, 0, ETH_PATH);
const TRACKED_ETH = { tableApp: "Ethereum", appEvidence: "tracked", layer: "app" } as const;

function explosive<T extends object>(target: T, forbidden: readonly string[]): T {
  forbidden.forEach(key =>
    Object.defineProperty(target, key, {
      get: () => {
        throw new Error(`read ${key}`);
      },
    }),
  );
  return target;
}

describe("projectSelection reads", () => {
  it("should never read the fields outside its allowlist", () => {
    const decoded = exchange({ ...TRACKED_ETH, request: GET_ADDRESS, response: ok() });
    explosive(decoded.raw, ["id", "channel", "logIndices", "transportError"]);
    explosive(decoded, [
      "sentence",
      "appLabel",
      "statusLabel",
      "statusDetails",
      "logHint",
      "entries",
      "apdu",
      "response",
      "outcome",
    ]);
    const built = explosive(group("single", [decoded]), ["id", "sentence", "outcome"]);
    expect(() => project([built])).not.toThrow();
  });

  it("should accept deeply frozen inputs and drop every extra key", () => {
    const groups = deepFreeze([single({ ...TRACKED_ETH, request: GET_ADDRESS, response: ok() })]);
    const text = JSON.stringify(rootOf(groups));
    expect(text).not.toContain(SECRET_EXTRA);
    expect(text).not.toContain("secretExtra");
  });

  it("should skip groups without items", () => {
    const empty = group("single", []);
    const broken = { ...group("single", []), items: undefined } as unknown as ExchangeGroup;
    const projection = project([empty, broken, single({ request: GET_ADDRESS })]);
    expect(projection.stats.items).toBe(1);
    expect(((describeNode(projection.root) as Json).items as Json[])[0].ref).toBe("G1");
  });
});

describe("exchange metadata", () => {
  it("should number sessions by first appearance and drop the session id", () => {
    const groups = ["uuid-b", "uuid-a", "uuid-b", undefined, ""].map(sessionId =>
      single({ request: GET_ADDRESS, sessionId }),
    );
    const sessions = itemsOf(groups).map(item => (item.exchange as Json).session);
    expect(sessions).toEqual(["S1", "S2", "S1", null, null]);
  });

  it("should give times relative to the earliest exchange, clamped", () => {
    const groups = [
      1_700_000_000_500,
      1_700_000_000_000,
      1_800_000_000_000,
      undefined,
      Number.NaN,
    ].map(time => single({ request: GET_ADDRESS, time }));
    expect(itemsOf(groups).map(item => (item.exchange as Json).tMs)).toEqual([
      500,
      0,
      999_999_999,
      null,
      null,
    ]);
  });

  it("should give null times when no exchange has a time", () => {
    expect(exchangeOf({ request: GET_ADDRESS }).tMs).toBeNull();
  });

  it("should map the device model and drop unknown ones", () => {
    expect(rootOf([single({ request: GET_ADDRESS })], "europa").device).toBe("flex");
    expect(rootOf([single({ request: GET_ADDRESS })], "Alice's Stax").device).toBeNull();
    expect(rootOf([single({ request: GET_ADDRESS })]).device).toBeNull();
  });

  it("should treat an unknown layer as unknown", () => {
    const projected = exchangeOf({
      ...TRACKED_ETH,
      layer: "hostile" as never,
      request: GET_ADDRESS,
    });
    expect(projected).toMatchObject({ layer: "unknown", app: null, coverage: "lengths-only" });
  });

  it("should keep valid chunk positions only", () => {
    const chunkOf = (chunk: ExchangeSpec["chunk"]) =>
      exchangeOf({ request: GET_ADDRESS, chunk }).chunk;
    expect(chunkOf({ index: 2, total: 3 })).toEqual({ index: 2, total: 3 });
    expect(chunkOf({ index: 4, total: 3 })).toBeNull();
    expect(chunkOf({ index: 0, total: 3 })).toBeNull();
    expect(chunkOf({ index: 1, total: 10_000 })).toBeNull();
    expect(chunkOf({ index: 1.5, total: 3 })).toBeNull();
    expect(chunkOf(undefined)).toBeNull();
  });
});

describe("command names", () => {
  const named = (spec: ExchangeSpec) => {
    const projected = exchangeOf({ ...TRACKED_ETH, request: GET_ADDRESS, response: ok(), ...spec });
    return [projected.command, projected.nameSource];
  };

  it("should keep a registry name that matches the scope", () => {
    expect(named({ name: "getAddress", nameSource: "registry" })).toEqual([
      "getAddress",
      "registry",
    ]);
    expect(named({ name: "GetAddress", nameSource: "guess" })).toEqual(["getAddress", "guess"]);
  });

  it("should keep every part of a joined registry name", () => {
    const request = apdu(0xe0, 0x04, 0, 0, ETH_PATH);
    expect(
      named({ request, name: "signTransaction / storeTransaction", nameSource: "registry" }),
    ).toEqual(["signTransaction / storeTransaction", "registry"]);
    expect(named({ request, name: "signTransaction / evil", nameSource: "registry" })).toEqual([
      null,
      "generic",
    ]);
  });

  it("should accept log names from the closed vocabulary only", () => {
    expect(named({ name: "provideERC20TokenInformation", nameSource: "log" })).toEqual([
      "provideERC20TokenInformation",
      "log",
    ]);
    expect(
      named({ name: "[sendCommand] 7XbQq2cYLu6TsFxv3DBGM1Ce1FhUH6fbuz", nameSource: "log" }),
    ).toEqual([null, "generic"]);
  });

  it("should drop generic names, unknown sources and non-string names", () => {
    expect(named({ name: "getAddress", nameSource: "generic" })).toEqual([null, "generic"]);
    expect(named({ name: "getAddress", nameSource: "hostile" as never })).toEqual([
      null,
      "generic",
    ]);
    expect(named({ name: 7 as never, nameSource: "registry" })).toEqual([null, "generic"]);
  });

  it("should name nothing in an untracked app", () => {
    expect(named({ appEvidence: "inferred", name: "getAddress", nameSource: "registry" })).toEqual([
      null,
      "generic",
    ]);
  });

  it("should name common commands from the common table even when untracked", () => {
    const projected = exchangeOf({
      appEvidence: "inferred",
      layer: "unknown",
      request: apdu(0xb0, 0x01, 0, 0),
      name: "getAppAndVersion",
      nameSource: "registry",
    });
    expect(projected.command).toBe("getAppAndVersion");
  });

  it("should name dashboard and cross-app commands from their tables", () => {
    expect(
      exchangeOf({
        layer: "os",
        request: apdu(0xe0, 0x01, 0, 0),
        name: "getOsVersion",
        nameSource: "registry",
      }).command,
    ).toBe("getOsVersion");
    expect(
      exchangeOf({
        ...TRACKED_ETH,
        request: apdu(0xe0, 0x2e, 0, 0, [1]),
        name: "renameContact",
        nameSource: "registry",
      }).command,
    ).toBe("renameContact");
  });

  it("should keep up to five known alternatives", () => {
    const candidates = [
      "getAddress",
      "Ethereum: getAddress",
      "OS: listApps",
      "Dashboard: openApp",
      "getAddress",
      "Unknown: getAddress",
      "Ethereum: evil",
      "not a candidate",
      "getPubKey",
      "signPsbt",
      "closeApp",
    ];
    expect(exchangeOf({ request: GET_ADDRESS, candidates }).alternatives).toEqual([
      "getAddress",
      "Ethereum: getAddress",
      "OS: listApps",
      "Dashboard: openApp",
      "getPubKey",
    ]);
    const notAList = {
      ...exchange({ request: GET_ADDRESS }),
      candidates: "getAddress",
    } as unknown as DecodedExchange;
    expect((itemsOf([group("single", [notAList])])[0].exchange as Json).alternatives).toEqual([]);
    expect(
      exchangeOf({ request: GET_ADDRESS, candidates: [7, "closeApp"] as never }).alternatives,
    ).toEqual(["closeApp"]);
  });
});

describe("coverage", () => {
  it.each([
    ["a non-hex request", { request: "zz00" }],
    ["an odd request", { request: "e002000" }],
    ["a short request", { request: "e002" }],
    ["a missing request", {}],
    ["an Lc that disagrees with the data", { request: "e00200000201" }],
    ["a short response", { request: GET_ADDRESS, response: "90" }],
    ["a non-string response", { request: GET_ADDRESS, response: 9000 as never }],
  ])("should mark %s as malformed with no lengths", (_, spec) => {
    const projected = exchangeOf({
      ...TRACKED_ETH,
      kitResult: { status: "SUCCESS", data: 1 },
      ...spec,
    });
    expect(projected).toMatchObject({
      coverage: "malformed",
      lc: null,
      request: {},
      kitResult: null,
    });
    expect([null, { length: null, fields: {} }]).toContainEqual(projected.response);
  });

  it("should keep the header and status of a malformed request", () => {
    const projected = exchangeOf({ ...TRACKED_ETH, request: "e00200000201", response: "6a80" });
    expect(projected.apdu).toEqual({ cla: "E0", ins: "02", p1: "00", p2: "00" });
    expect(projected.status).toEqual({
      sw: "6A80",
      label: "Invalid data received",
      outcome: "error",
    });
    expect(projected.response).toEqual({ length: null, fields: {} });
  });

  it("should give a null header and status when nothing parses", () => {
    expect(exchangeOf({ request: "zz", response: "zz" })).toMatchObject({
      apdu: null,
      status: null,
    });
  });

  it("should accept a four-byte request without Lc", () => {
    expect(exchangeOf({ layer: "os", request: "e0010000", response: ok() })).toMatchObject({
      coverage: "decoded",
      lc: null,
    });
  });

  it("should mark a pending request when there is no response", () => {
    expect(exchangeOf({ ...TRACKED_ETH, request: GET_ADDRESS })).toMatchObject({
      response: null,
      status: { sw: null, label: "no response", outcome: "pending" },
    });
  });

  it("should give lengths only for an untracked app", () => {
    const response = ok([
      ...lengthValue(Array.from(patternBytes(65, 1))),
      ...lengthValue(asciiBytes("ab".repeat(20))),
    ]);
    const projected = exchangeOf({
      tableApp: "Ethereum",
      appEvidence: "inferred",
      request: GET_ADDRESS,
      response,
      kitResult: { status: "SUCCESS", data: { publicKey: "04", address: "0x00" } },
    });
    expect(projected).toMatchObject({
      app: null,
      coverage: "lengths-only",
      lc: 21,
      request: {},
      response: { length: 107, fields: {} },
      kitResult: null,
    });
  });

  it("should give lengths only for an app outside the registry", () => {
    expect(exchangeOf({ tableApp: "Alice's App", request: GET_ADDRESS }).coverage).toBe(
      "lengths-only",
    );
    expect(exchangeOf({ request: GET_ADDRESS }).coverage).toBe("lengths-only");
  });

  it("should block by the device app name when the registry has no table for it", () => {
    const projected = exchangeOf({
      ...TRACKED_ETH,
      tableApp: undefined,
      openApp: { name: "Ledger Sync", certainty: "observed" },
      request: apdu(0xe0, 0x07, 0, 0, patternBytes(16, 3)),
      response: ok(patternBytes(6, 4)),
    });
    expect(projected).toMatchObject({
      app: null,
      lc: null,
      coverage: "blocked",
      request: { payload: "[BLOCKED:LedgerSync]" },
      response: { length: null, fields: {} },
    });
  });

  it("should block an app hosted as a library by the Exchange app", () => {
    const projected = exchangeOf({
      tableApp: "Solana",
      appEvidence: "tracked",
      layer: "app",
      openApp: { name: "Exchange", library: "Exchange", certainty: "observed" },
      request: apdu(0xe0, 0x05, 0, 0, pathBytes([H(44), H(501)])),
      response: ok(),
    });
    expect(projected).toMatchObject({
      coverage: "blocked",
      request: { payload: "[BLOCKED:ExchangeApp]" },
    });
  });

  it("should give lengths only when the observed app contradicts the table app", () => {
    const projected = exchangeOf({
      ...TRACKED_ETH,
      openApp: { name: "Solana", certainty: "observed" },
      request: GET_ADDRESS,
      response: ok(),
    });
    expect(projected).toMatchObject({ app: null, coverage: "lengths-only", lc: 21 });
  });

  it.each([
    ["an assumed app", { name: "Solana", certainty: "assumed" }],
    ["a library host", { name: "Solana", library: "Solana", certainty: "observed" }],
    ["the same app", { name: "Ethereum", certainty: "observed" }],
    ["a malformed state", null],
    ["a non-string name", { name: 42, certainty: "observed" }],
  ])("should keep the table app when the open app is %s", (_, openApp) => {
    const projected = exchangeOf({ ...TRACKED_ETH, openApp, request: GET_ADDRESS, response: ok() });
    expect(projected).toMatchObject({ app: "Ethereum", coverage: "decoded" });
  });

  it("should give no response view to an untracked pending request", () => {
    expect(exchangeOf({ appEvidence: "inferred", request: GET_ADDRESS }).response).toBeNull();
  });

  it("should block without any length, size or kit result", () => {
    const projected = exchangeOf({
      layer: "os",
      request: apdu(0xe0, 0xd2, 0, 0, asciiBytes("Alice's Stax")),
      response: ok(),
      kitResult: { status: "SUCCESS", data: "Alice's Stax" },
    });
    expect(projected).toMatchObject({
      coverage: "blocked",
      lc: null,
      request: { payload: "[BLOCKED:DeviceName]" },
      response: { length: null, fields: {} },
      status: { sw: "9000", label: "Success", outcome: "success" },
      kitResult: null,
    });
    expect(exchangeOf({ layer: "os", request: apdu(0xe0, 0xd2, 0, 0, [1]) }).response).toBeNull();
  });

  it("should decode a tracked Ethereum getAddress with its kit result", () => {
    const publicKey = patternBytes(65, 1);
    const projected = exchangeOf({
      ...TRACKED_ETH,
      request: GET_ADDRESS,
      response: ok([
        ...lengthValue(Array.from(publicKey)),
        ...lengthValue(asciiBytes("ab".repeat(20))),
      ]),
      kitResult: {
        status: "SUCCESS",
        data: { publicKey: hex(publicKey), address: `0x${"ab".repeat(20)}` },
      },
    });
    expect(projected).toMatchObject({
      app: "Ethereum",
      coverage: "decoded",
      lc: 21,
      request: { path: "44'/60'/{Acct=7}'/0/{Idx=123}" },
      response: { length: 107, fields: { address: `{Address:bytes:0x${"ab".repeat(20)}}` } },
      status: { sw: "9000", label: "Success", outcome: "success" },
      kitResult: { status: "SUCCESS", data: { address: `{Address:bytes:0x${"ab".repeat(20)}}` } },
    });
  });

  it("should hide the data of a failed decode under the rule's class", () => {
    const projected = exchangeOf({ ...TRACKED_ETH, request: apdu(0xe0, 0x04, 0x01, 0, [9, 9]) });
    expect(projected).toMatchObject({
      coverage: "opaque",
      request: { data: "{TxData:bytes:0x0909}" },
    });
  });

  it("should hide unlisted commands of a tracked app as data", () => {
    const projected = exchangeOf({
      ...TRACKED_ETH,
      request: apdu(0xe0, 0x22, 0, 0, [1, 2]),
      response: ok([3]),
    });
    expect(projected).toMatchObject({
      coverage: "opaque",
      request: { data: "{Data:bytes:0x0102}" },
      response: { length: 1, fields: { data: "{Data:bytes:0x03}" } },
      kitResult: null,
    });
  });

  it("should give opaque coverage to an unlisted command without data", () => {
    const projected = exchangeOf({
      tableApp: "Polkadot",
      request: apdu(0xf9, 0x01, 0, 0),
      response: ok(),
    });
    expect(projected).toMatchObject({ app: "Polkadot", coverage: "opaque", request: {} });
  });

  it("should decode a tracked dashboard openApp", () => {
    expect(
      exchangeOf({
        layer: "os",
        request: apdu(0xe0, 0xd8, 0, 0, asciiBytes("Ethereum")),
        response: ok(),
      }),
    ).toMatchObject({ app: "Dashboard", coverage: "decoded", request: { appName: "Ethereum" } });
  });

  it("should decode getAppAndVersion through the common rule when untracked", () => {
    const response = ok([
      1,
      ...lengthValue(asciiBytes("Ethereum")),
      ...lengthValue(asciiBytes("1.13.0")),
    ]);
    const projected = exchangeOf({
      appEvidence: "inferred",
      layer: "unknown",
      request: apdu(0xb0, 0x01, 0, 0),
      response,
      kitResult: { status: "SUCCESS", data: { name: "Ethereum", version: "1.13.0" } },
    });
    expect(projected).toMatchObject({
      app: null,
      coverage: "decoded",
      response: { fields: { appName: "Ethereum", appVersion: "1.13.0" } },
      kitResult: { status: "SUCCESS", data: { name: "Ethereum", version: "1.13.0" } },
    });
  });

  it("should label status words with the tracked app's tables", () => {
    expect(exchangeOf({ ...TRACKED_ETH, request: GET_ADDRESS, response: "6985" }).status).toEqual({
      sw: "6985",
      label: "Rejected by user",
      outcome: "error",
    });
  });
});

describe("group shapes", () => {
  const chunk = (index: number, total: number, response = ok()): DecodedExchange =>
    exchange({
      ...TRACKED_ETH,
      request: apdu(
        0xe0,
        0x04,
        index === 1 ? 0 : 0x80,
        0,
        patternBytes(index === 1 ? 30 : 10 + index, index),
      ),
      response,
      name: "signTransaction",
      nameSource: "registry",
      chunk: { index, total },
    });
  const chunksOf = (total: number, responses: (index: number) => string = () => ok()) =>
    group(
      "chunks",
      Array.from({ length: total }, (_, offset) => chunk(offset + 1, total, responses(offset + 1))),
    );
  const refs = (list: unknown) => (list as Json[]).map(item => item.ref);

  it("should keep a single exchange as it is", () => {
    expect(itemsOf([single({ request: GET_ADDRESS })])[0]).toMatchObject({
      ref: "G1",
      kind: "single",
    });
  });

  it("should keep two head and two tail chunks and count the middle", () => {
    const responses = (index: number) => (index === 4 ? "6a80" : index === 5 ? "zz" : ok());
    const [item] = itemsOf([chunksOf(7, responses)]);
    expect(item).toMatchObject({
      ref: "G1",
      kind: "chunks",
      app: "Ethereum",
      command: "signTransaction",
      count: 7,
    });
    expect(refs(item.head)).toEqual(["E1", "E2"]);
    expect(refs(item.tail)).toEqual(["E6", "E7"]);
    expect(item.middle).toEqual({
      count: 3,
      lc: [
        { value: 13, count: 1 },
        { value: 14, count: 1 },
      ],
      sw: [
        { sw: "6A80", count: 1 },
        { sw: "9000", count: 1 },
      ],
    });
  });

  it("should leave the middle empty for short chunk groups", () => {
    const [two, three] = itemsOf([chunksOf(2), chunksOf(3)]);
    expect([refs(two.head), refs(two.tail)]).toEqual([["E1", "E2"], []]);
    expect([refs(three.head), refs(three.tail)]).toEqual([["E3", "E4"], ["E5"]]);
    expect((three.middle as Json).count).toBe(0);
  });

  it("should merge a fully blocked chunk group into one item that hides how many exchanges it took", () => {
    const blockedChunk = (index: number) =>
      exchange({
        ...TRACKED_ETH,
        request: apdu(0xe0, 0x2e, index === 9 ? 0x80 : 0, 0, [index]),
        response: index === 9 ? "6985" : ok(),
        chunk: { index, total: 9 },
      });
    const chunks = group("chunks", [1, 2, 3, 4, 5, 6, 7, 8, 9].map(blockedChunk));
    const projection = project([chunks, single({ request: GET_ADDRESS })]);
    const [blocked, next] = (describeNode(projection.root) as Json).items as Json[];
    expect(blocked).toEqual({
      ref: "G1",
      kind: "blocked",
      exchange: expect.objectContaining({
        ref: "E1",
        apdu: { cla: "E0", ins: "2E", p1: null, p2: null },
        lc: null,
        coverage: "blocked",
        request: { payload: "[BLOCKED:Contacts]" },
        response: { length: null, fields: {} },
        status: expect.objectContaining({ sw: "6985" }),
        chunk: null,
      }),
    });
    expect((next.exchange as Json).ref).toBe("E2");
    expect(projection.stats.exchanges).toBe(2);
    const text = JSON.stringify(describeNode(projection.root));
    expect(text).not.toContain('"count"');
    expect(text).not.toContain('"total"');
    expect(text).not.toContain('"80"');
  });

  it("should merge a fully blocked repeat group too", () => {
    const blockedPoll = () =>
      exchange({ layer: "os", request: apdu(0xe0, 0x50, 0, 0), response: ok() });
    const [item] = itemsOf([group("repeat", [blockedPoll(), blockedPoll(), blockedPoll()])]);
    expect(item).toMatchObject({ ref: "G1", kind: "blocked" });
    expect(item).not.toHaveProperty("count");
  });

  it("should hide P1, P2 and the chunk position of blocked members of a mixed group", () => {
    const [item] = itemsOf([
      group("chunks", [
        exchange({
          ...TRACKED_ETH,
          request: apdu(0xe0, 0x2e, 0x80, 0x01, [1]),
          chunk: { index: 1, total: 2 },
        }),
        exchange({ ...TRACKED_ETH, request: "e02e800102", chunk: { index: 2, total: 2 } }),
      ]),
    ]);
    const [blocked, malformed] = item.head as Json[];
    expect(item.kind).toBe("chunks");
    expect(blocked).toMatchObject({
      apdu: { p1: null, p2: null },
      chunk: null,
      coverage: "blocked",
    });
    expect(malformed).toMatchObject({
      apdu: { p1: "80", p2: "01" },
      chunk: { index: 2, total: 2 },
      coverage: "malformed",
    });
  });

  it("should summarise a series like chunks under its own kind", () => {
    const [item] = itemsOf([
      group(
        "series",
        [1, 2, 3].map(() => exchange({ ...TRACKED_ETH, request: GET_ADDRESS, response: ok() })),
      ),
    ]);
    expect(item).toMatchObject({ ref: "G1", kind: "series", count: 3, middle: { count: 0 } });
  });

  it("should treat a multi-item single group as chunks", () => {
    const kinds: ExchangeGroupKind[] = ["single"];
    const [item] = itemsOf(kinds.map(kind => group(kind, [chunk(1, 2), chunk(2, 2)])));
    expect(item.kind).toBe("chunks");
  });

  it("should collapse a repeat group into one polling item", () => {
    const poll = (time: number, response?: string) =>
      exchange({
        layer: "os",
        request: apdu(0xe0, 0x01, 0, 0),
        response,
        time,
        name: "getOsVersion",
        nameSource: "registry",
      });
    const [item] = itemsOf([
      group("repeat", [
        poll(1000, ok()),
        poll(1500, "5515"),
        poll(1600, ok()),
        poll(1700),
        poll(1800, "zz"),
      ]),
    ]);
    expect(item).toMatchObject({
      ref: "G1",
      kind: "polling",
      app: "Dashboard",
      command: "getOsVersion",
      count: 5,
      firstTMs: 0,
      lastTMs: 800,
      statuses: [
        { sw: "5515", label: "Device is locked.", count: 1 },
        { sw: "9000", label: "Success", count: 2 },
        { sw: null, label: null, count: 1 },
        { sw: null, label: "no response", count: 1 },
      ],
    });
    expect((item.sample as Json).ref).toBe("E1");
  });

  it("should continue exchange refs across groups", () => {
    const items = itemsOf([chunksOf(3), single({ request: GET_ADDRESS })]);
    expect((items[1].exchange as Json).ref).toBe("E4");
  });
});

describe("selection summary", () => {
  it("should keep 30 head and 10 tail items with their original refs", () => {
    const groups = Array.from({ length: 45 }, (_, index) =>
      group(
        index === 32 ? "chunks" : "single",
        index === 32
          ? [exchange({ request: GET_ADDRESS }), exchange({ request: GET_ADDRESS })]
          : [exchange({ request: GET_ADDRESS })],
      ),
    );
    const projection = project(groups);
    const root = describeNode(projection.root) as Json;
    const items = root.items as Json[];
    expect(items).toHaveLength(40);
    expect(items[29].ref).toBe("G30");
    expect(items[30].ref).toBe("G36");
    expect((items[30].exchange as Json).ref).toBe("E37");
    expect(root.truncated).toEqual({ omittedItems: 5, omittedExchanges: 6 });
    expect(projection.stats).toMatchObject({
      exchanges: 46,
      items: 45,
      truncation: { omittedItems: 5, omittedExchanges: 6, after: 30, before: 36 },
    });
  });

  it("should count a left-out blocked group as one exchange", () => {
    const blockedChunks = Array.from({ length: 4 }, (_, index) =>
      exchange({ ...TRACKED_ETH, request: apdu(0xe0, 0x2e, 0, 0, [index]), response: ok() }),
    );
    const groups = Array.from({ length: 45 }, (_, index) =>
      index === 32 ? group("chunks", blockedChunks) : single({ request: GET_ADDRESS }),
    );
    const projection = project(groups);
    const items = (describeNode(projection.root) as Json).items as Json[];
    expect((items[30].exchange as Json).ref).toBe("E36");
    expect(projection.stats).toMatchObject({
      exchanges: 45,
      truncation: { omittedItems: 5, omittedExchanges: 5 },
    });
  });

  it("should report tracked apps, raw data, declassified versions and counts", () => {
    const response = ok([
      1,
      ...lengthValue(asciiBytes("Ethereum")),
      ...lengthValue(asciiBytes("1.13.0")),
    ]);
    const projection = project([
      single({ ...TRACKED_ETH, request: GET_ADDRESS, response: ok() }),
      single({ tableApp: "Solana", request: apdu(0xe0, 0x05, 0, 0, pathBytes([H(44), H(501)])) }),
      single({ ...TRACKED_ETH, request: apdu(0xb0, 0x01, 0, 0), response }),
      single({ appEvidence: "inferred", request: GET_ADDRESS }),
      single({ layer: "os", request: apdu(0xe0, 0x52, 0, 0) }),
      single({ layer: "os", request: apdu(0xe0, 0x50, 0, 0) }),
      single({ ...TRACKED_ETH, request: apdu(0xe0, 0x2e, 0, 0) }),
      single({ request: "zz", response: "" }),
    ]);
    expect(projection.apps).toEqual(["Ethereum", "Solana"]);
    expect(projection.declassified).toEqual(["1.13.0"]);
    expect(projection.rawData.map(bytes => hex(bytes))).toContain(GET_ADDRESS);
    expect(projection.rawData).toHaveLength(9);
    expect(projection.stats).toMatchObject({
      lengthsOnly: 1,
      blocked: [
        { reason: "Contacts", count: 1 },
        { reason: "SecureChannel", count: 2 },
      ],
      truncation: null,
    });
    expect((describeNode(projection.root) as Json).truncated).toBeNull();
  });
});
