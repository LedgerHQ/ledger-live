import { SuiInvalidConfigError } from "./errors";
import { makeSuiConfig } from "./test/context";
import {
  DEFAULT_BATCH_SIZE,
  DEFAULT_CACHE_TTL_MS,
  DEFAULT_CONCURRENCY,
  DEFAULT_LEDGER_VALIDATOR,
  DEFAULT_MAX_SYNC_TRANSACTIONS,
  DEFAULT_MAX_TX_QUERY,
  DEFAULT_PRELOAD_MAX_AGE_MS,
  DEFAULT_RETRIES,
  DEFAULT_RETRY_DELAY_MS,
  DEFAULT_TIMEOUT_MS,
  getBatchSize,
  getCacheTtlMs,
  getConcurrency,
  getFetchTuning,
  getGraphqlUrl,
  getGrpcUrl,
  getHistoryTuning,
  getLedgerClientVersion,
  getLedgerValidator,
  getPreloadMaxAgeMs,
} from "./tuning";

const withNode = (node: Record<string, unknown>) =>
  makeSuiConfig({
    node: { graphqlUrl: "https://g.example", grpcUrl: "https://r.example", ...node },
  });

describe("tuning defaults", () => {
  it("answers the named defaults when no optional field is set", () => {
    const config = makeSuiConfig();
    expect(getFetchTuning(config)).toEqual({
      retries: DEFAULT_RETRIES,
      retryDelayMs: DEFAULT_RETRY_DELAY_MS,
      timeoutMs: DEFAULT_TIMEOUT_MS,
    });
    expect(getHistoryTuning(config)).toEqual({
      pageSize: DEFAULT_MAX_TX_QUERY,
      limit: DEFAULT_MAX_SYNC_TRANSACTIONS,
    });
    expect(getCacheTtlMs(config)).toBe(DEFAULT_CACHE_TTL_MS);
    expect(getConcurrency(config)).toBe(DEFAULT_CONCURRENCY);
    expect(getBatchSize(config)).toBe(DEFAULT_BATCH_SIZE);
    expect(getPreloadMaxAgeMs(config)).toBe(DEFAULT_PRELOAD_MAX_AGE_MS);
    expect(getLedgerValidator(config)).toBe(DEFAULT_LEDGER_VALIDATOR);
    expect(getLedgerClientVersion(config)).toBeUndefined();
  });

  it("pins the named defaults", () => {
    expect(DEFAULT_RETRIES).toBe(3);
    expect(DEFAULT_RETRY_DELAY_MS).toBe(200);
    expect(DEFAULT_TIMEOUT_MS).toBe(30_000);
    expect(DEFAULT_MAX_TX_QUERY).toBe(50);
    expect(DEFAULT_MAX_SYNC_TRANSACTIONS).toBe(300);
    expect(DEFAULT_CACHE_TTL_MS).toBe(60_000);
    expect(DEFAULT_CONCURRENCY).toBe(4);
    expect(DEFAULT_BATCH_SIZE).toBe(100);
    expect(DEFAULT_PRELOAD_MAX_AGE_MS).toBe(1_800_000);
  });
});

describe("tuning overrides", () => {
  it("reads every optional field from the config", () => {
    const config = {
      ...withNode({
        retries: 5,
        retryDelayMs: 10,
        timeoutMs: 1000,
        maxTxQuery: 20,
        maxSyncTransactions: 400,
        cacheTtlMs: 5,
        concurrency: 2,
        batchSize: 7,
      }),
      validators: { preloadMaxAgeMs: 9 },
      staking: { ledgerValidator: `0x${"ab".repeat(32)}` },
      ledgerClientVersion: "lld/9.9.9",
    };
    expect(getFetchTuning(config)).toEqual({ retries: 5, retryDelayMs: 10, timeoutMs: 1000 });
    expect(getHistoryTuning(config)).toEqual({ pageSize: 20, limit: 400 });
    expect(getCacheTtlMs(config)).toBe(5);
    expect(getConcurrency(config)).toBe(2);
    expect(getBatchSize(config)).toBe(7);
    expect(getPreloadMaxAgeMs(config)).toBe(9);
    expect(getLedgerValidator(config)).toBe(`0x${"ab".repeat(32)}`);
    expect(getLedgerClientVersion(config)).toBe("lld/9.9.9");
  });

  it("answers a configured Ledger validator in lowercase, as the node reports addresses", () => {
    const config = { ...makeSuiConfig(), staking: { ledgerValidator: `0x${"AB".repeat(32)}` } };
    expect(getLedgerValidator(config)).toBe(`0x${"ab".repeat(32)}`);
  });

  it("treats an empty client version as unset", () => {
    expect(getLedgerClientVersion(makeSuiConfig({ ledgerClientVersion: "" }))).toBeUndefined();
  });
});

describe("tuning validation", () => {
  it.each([0, -1, 1.5, Number.NaN, "3", null, 11])("rejects node.retries %p", value => {
    expect(() => getFetchTuning(withNode({ retries: value }))).toThrow(SuiInvalidConfigError);
  });

  it.each([
    ["node.retryDelayMs", { retryDelayMs: 0 }],
    ["node.timeoutMs", { timeoutMs: "1" }],
    ["node.timeoutMs far above the delay cap", { timeoutMs: 2_147_483_648 }],
    ["node.retryDelayMs above the delay cap", { retryDelayMs: 600_001 }],
  ])("rejects %s", (_field, node) => {
    expect(() => getFetchTuning(withNode(node))).toThrow(SuiInvalidConfigError);
  });

  it.each([
    ["cache TTL", () => getCacheTtlMs(withNode({ cacheTtlMs: 0 }))],
    ["concurrency", () => getConcurrency(withNode({ concurrency: -2 }))],
    ["batch size", () => getBatchSize(withNode({ batchSize: 0.5 }))],
    [
      "preload max age",
      () => getPreloadMaxAgeMs({ ...makeSuiConfig(), validators: { preloadMaxAgeMs: 0 } }),
    ],
  ])("rejects an invalid %s", (_name, read) => {
    expect(read).toThrow(SuiInvalidConfigError);
  });

  it.each(["", "0x12", "not-an-address", 42])("rejects staking.ledgerValidator %p", value => {
    const config = { ...makeSuiConfig(), staking: { ledgerValidator: value } } as never;
    expect(() => getLedgerValidator(config)).toThrow(SuiInvalidConfigError);
  });

  it.each([3, "lld/1\n", "lld/1é"])("rejects the client version %p", value => {
    expect(() =>
      getLedgerClientVersion(makeSuiConfig({ ledgerClientVersion: value as never })),
    ).toThrow(SuiInvalidConfigError);
  });

  it("raises the config error for a value that cannot be serialized", () => {
    const cyclic: Record<string, unknown> = Object.create(null);
    cyclic.self = cyclic;
    expect(() => getFetchTuning(withNode({ retries: 3n }))).toThrow(SuiInvalidConfigError);
    expect(() => getFetchTuning(withNode({ retries: cyclic }))).toThrow(/got an unprintable value/);
  });

  it.each([
    undefined,
    "",
    "not-a-url",
    " https://x.example",
    "ftp://x.example",
    "https://?x",
    "https://exa mple.com",
    "https://example.com:abc",
    "https://example.com:65536",
    "https://[:::]",
    "https://999.0.0.1",
    "https://user:pass@example.com/graphql",
    "https:example.com/graphql",
  ])("rejects the graphql url %p", graphqlUrl => {
    expect(() => getGraphqlUrl(withNode({ graphqlUrl }))).toThrow(SuiInvalidConfigError);
  });

  it.each([
    "https://sui.coin.ledger.com/graphql",
    "https://sui.coin.ledger.com",
    "https://graphql.testnet.sui.io/graphql",
    "https://fullnode.testnet.sui.io:443",
    "http://127.0.0.1:9000",
    "http://localhost:9000",
  ])("accepts the url %s", grpcUrl => {
    expect(getGrpcUrl(withNode({ grpcUrl }))).toBe(grpcUrl);
  });

  it("rejects a missing gRPC url and a config without a node", () => {
    expect(() => getGrpcUrl(withNode({ grpcUrl: undefined }))).toThrow(SuiInvalidConfigError);
    expect(() => getGrpcUrl({ ...makeSuiConfig(), node: undefined } as never)).toThrow(
      SuiInvalidConfigError,
    );
  });

  it("accepts up to 10 attempts", () => {
    expect(getFetchTuning(withNode({ retries: 10 })).retries).toBe(10);
  });

  it("answers the configured urls", () => {
    const config = withNode({});
    expect(getGraphqlUrl(config)).toBe("https://g.example");
    expect(getGrpcUrl(config)).toBe("https://r.example");
  });

  describe("history limits", () => {
    it.each([
      ["a page size of 0", { maxTxQuery: 0 }],
      ["a page size above the server cap", { maxTxQuery: 51 }],
      ["a total below the default", { maxSyncTransactions: 299 }],
      ["a total of 1", { maxSyncTransactions: 1 }],
      ["more than 50 pages", { maxTxQuery: 5, maxSyncTransactions: 300 }],
      ["a fractional total", { maxSyncTransactions: 300.5 }],
    ])("rejects %s", (_name, node) => {
      expect(() => getHistoryTuning(withNode(node))).toThrow(SuiInvalidConfigError);
    });

    it.each([
      [
        { maxTxQuery: 6, maxSyncTransactions: 300 },
        { pageSize: 6, limit: 300 },
      ],
      [{ maxSyncTransactions: 1000 }, { pageSize: 50, limit: 1000 }],
      [
        { maxTxQuery: 50, maxSyncTransactions: 300 },
        { pageSize: 50, limit: 300 },
      ],
    ])("accepts %j", (node, expected) => {
      expect(getHistoryTuning(withNode(node))).toEqual(expected);
    });
  });
});
