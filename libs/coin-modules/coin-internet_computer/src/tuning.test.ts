import type { IcpCurrencyConfig } from "./config";
import { IcpInvalidConfigError } from "./errors";
import { icpConfig } from "./fixtures/config";
import {
  DEFAULT_BROADCAST_RETRIES,
  DEFAULT_BROADCAST_RETRY_DELAY_MS,
  DEFAULT_MAX_TX_QUERY,
  DEFAULT_MIN_NEURON_STAKE,
  DEFAULT_TRANSFER_FEE,
  getBroadcastPolling,
  getBroadcastRetries,
  getBroadcastRetryDelayMs,
  getGatewayUrl,
  getMaxTxQuery,
  getMinNeuronStake,
  getParams,
  getTransferFee,
} from "./tuning";

const config = (fields: Record<string, unknown> = {}): IcpCurrencyConfig =>
  ({ ...icpConfig, ...fields }) as IcpCurrencyConfig;

describe("getGatewayUrl", () => {
  it("is the configured gateway", () => {
    expect(getGatewayUrl(config({ gateway: { url: "http://127.0.0.1:4943" } }))).toBe(
      "http://127.0.0.1:4943",
    );
  });

  it("drops trailing slashes, so a broadcast path has no empty segment", () => {
    expect(getGatewayUrl(config({ gateway: { url: "http://127.0.0.1:4943//" } }))).toBe(
      "http://127.0.0.1:4943",
    );
  });

  it.each([
    ["an empty url", { gateway: { url: "" } }],
    ["a url of slashes only", { gateway: { url: "//" } }],
    ["a null url", { gateway: { url: null } }],
    ["a numeric url", { gateway: { url: 4943 } }],
    ["a missing url", { gateway: {} }],
    ["a missing gateway", { gateway: undefined }],
    ["a bigint url", { gateway: { url: 4943n } }],
  ])("throws on %s", (_, fields) => {
    expect(() => getGatewayUrl(config(fields))).toThrow(IcpInvalidConfigError);
  });

  it("throws the config error for a url that cannot be printed as JSON", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;

    expect(() => getGatewayUrl(config({ gateway: { url: cyclic } }))).toThrow(
      IcpInvalidConfigError,
    );
  });
});

type Reader = {
  name: string;
  read: (config: IcpCurrencyConfig) => number | bigint;
  set: (value: unknown) => Record<string, unknown>;
  fallback: number;
  invalidValues: unknown[];
  convert: (value: number) => number | bigint;
  configured?: number;
};

const POSITIVE_INVALID = [null, "4", 0, -1, 1.5, Number.NaN, Infinity, 2 ** 53, 4n];
const NON_NEGATIVE_INVALID = [null, "4", -1, 1.5, Number.NaN, Infinity, 2 ** 53, 4n];

const readers: Reader[] = [
  {
    name: "getMaxTxQuery",
    read: getMaxTxQuery,
    set: maxTxQuery => ({ gateway: { url: "http://node", maxTxQuery } }),
    fallback: DEFAULT_MAX_TX_QUERY,
    invalidValues: [...POSITIVE_INVALID, DEFAULT_MAX_TX_QUERY - 1],
    convert: n => n,
    configured: 250,
  },
  {
    name: "getBroadcastRetries",
    read: getBroadcastRetries,
    set: retries => ({ broadcast: { retries } }),
    fallback: DEFAULT_BROADCAST_RETRIES,
    invalidValues: POSITIVE_INVALID,
    convert: n => n,
  },
  {
    name: "getBroadcastRetryDelayMs",
    read: getBroadcastRetryDelayMs,
    set: retryDelayMs => ({ broadcast: { retryDelayMs } }),
    fallback: DEFAULT_BROADCAST_RETRY_DELAY_MS,
    invalidValues: NON_NEGATIVE_INVALID,
    convert: n => n,
  },
  {
    name: "getTransferFee",
    read: getTransferFee,
    set: transferFee => ({ fees: { transferFee } }),
    fallback: DEFAULT_TRANSFER_FEE,
    invalidValues: POSITIVE_INVALID,
    convert: n => BigInt(n),
  },
  {
    name: "getMinNeuronStake",
    read: getMinNeuronStake,
    set: minNeuronStake => ({ staking: { minNeuronStake } }),
    fallback: DEFAULT_MIN_NEURON_STAKE,
    invalidValues: POSITIVE_INVALID,
    convert: n => BigInt(n),
  },
];

describe.each(readers)("$name", ({ read, set, fallback, invalidValues, convert, configured }) => {
  it("is the default when the config sets nothing", () => {
    expect(read(icpConfig)).toBe(convert(fallback));
  });

  it("is the configured value", () => {
    const value = configured ?? 7;
    expect(read(config(set(value)))).toBe(convert(value));
  });

  it.each(invalidValues.map(value => [String(value), value]))("throws on %s", (_, value) => {
    expect(() => read(config(set(value)))).toThrow(IcpInvalidConfigError);
  });
});

describe("a group of fields that is not an object", () => {
  it.each([
    ["fees", getTransferFee],
    ["staking", getMinNeuronStake],
    ["broadcast", getBroadcastRetries],
    ["broadcast", getBroadcastRetryDelayMs],
    ["gateway", getMaxTxQuery],
  ] as const)("makes %s throw for null, a number and an array", (name, read) => {
    for (const value of [null, 3, []]) {
      expect(() => read(config({ [name]: value }))).toThrow(IcpInvalidConfigError);
    }
  });
});

describe("getBroadcastRetryDelayMs timer bound", () => {
  it("accepts the longest delay a timer honours", () => {
    expect(getBroadcastRetryDelayMs(config({ broadcast: { retryDelayMs: 2_147_483_647 } }))).toBe(
      2_147_483_647,
    );
  });

  it("refuses a longer one, which a timer would cut to 1 ms", () => {
    expect(() =>
      getBroadcastRetryDelayMs(config({ broadcast: { retryDelayMs: 2_147_483_648 } })),
    ).toThrow(IcpInvalidConfigError);
  });
});

describe("zero", () => {
  it("is a valid retry delay", () => {
    expect(getBroadcastRetryDelayMs(config({ broadcast: { retryDelayMs: 0 } }))).toBe(0);
  });

  it.each([
    ["retries", { broadcast: { retries: 0 } }, getBroadcastRetries],
    ["max tx query", { gateway: { url: "http://node", maxTxQuery: 0 } }, getMaxTxQuery],
    ["min neuron stake", { staking: { minNeuronStake: 0 } }, getMinNeuronStake],
    ["transfer fee", { fees: { transferFee: 0 } }, getTransferFee],
  ])("is not a valid %s", (_, fields, read) => {
    expect(() => read(config(fields))).toThrow(IcpInvalidConfigError);
  });
});

describe("defaults", () => {
  it("are the values the ledger and the governance canister have today", () => {
    expect(DEFAULT_TRANSFER_FEE).toBe(10_000);
    expect(DEFAULT_MIN_NEURON_STAKE).toBe(100_000_000);
  });

  it("make the default config resolve to mainnet", () => {
    expect(getGatewayUrl(icpConfig)).toBe("https://ic0.app");
  });
});

describe("getBroadcastPolling", () => {
  it("groups the retry count and the delay", () => {
    expect(getBroadcastPolling(config({ broadcast: { retries: 3, retryDelayMs: 50 } }))).toEqual({
      retries: 3,
      retryDelayMs: 50,
    });
  });

  it("throws when one of them is invalid", () => {
    expect(() => getBroadcastPolling(config({ broadcast: { retries: -1 } }))).toThrow(
      IcpInvalidConfigError,
    );
  });
});

describe("getParams", () => {
  it("groups the transfer fee and the minimum stake", () => {
    expect(getParams(config({ fees: { transferFee: 5 }, staking: { minNeuronStake: 9 } }))).toEqual(
      { transferFee: 5n, minNeuronStake: 9n },
    );
  });

  it("reads the fee without validating the minimum stake", () => {
    const params = getParams(config({ staking: { minNeuronStake: "bad" } }));

    expect(params.transferFee).toBe(BigInt(DEFAULT_TRANSFER_FEE));
    expect(() => params.minNeuronStake).toThrow(IcpInvalidConfigError);
  });

  it("reads the minimum stake without validating the fee", () => {
    const params = getParams(config({ fees: { transferFee: "bad" } }));

    expect(params.minNeuronStake).toBe(BigInt(DEFAULT_MIN_NEURON_STAKE));
    expect(() => params.transferFee).toThrow(IcpInvalidConfigError);
  });
});
