import type { TonCoinConfig } from "./config";
import { TonInvalidConfigError } from "./errors";
import { mockTonConfig } from "./test/context";
import {
  DEFAULT_JETTON_TRANSFER_MAX_FEE,
  DEFAULT_MAX_TX_QUERY,
  DEFAULT_MINIMUM_REQUIRED_BALANCE,
  getJettonTransferMaxFee,
  getMaxTxQuery,
  getMinimumRequiredBalance,
  getNodeUrl,
} from "./tuning";

const withNode = (node: Partial<TonCoinConfig["node"]>): TonCoinConfig =>
  ({ ...mockTonConfig, node }) as TonCoinConfig;
const withFees = (fees: TonCoinConfig["fees"]): TonCoinConfig => ({ ...mockTonConfig, fees });

describe("getNodeUrl", () => {
  it.each([
    ["https://h/api/v3", "https://h/api/v3"],
    ["https://h/api/v3/", "https://h/api/v3"],
    ["http://127.0.0.1:18083/api/v3", "http://127.0.0.1:18083/api/v3"],
    ["http://localhost:8081/api/v3", "http://localhost:8081/api/v3"],
  ])("normalizes %s", (url, expected) => {
    expect(getNodeUrl(withNode({ url }))).toBe(expected);
  });

  it.each([
    undefined,
    "",
    "not a url",
    "ftp://h/api",
    "http://ton.coin.ledger.com/api/v3",
    "https://h/api?",
    "https://h/api#",
    "https://h/api?x=1",
    "https://h/api/v3/ ",
    " https://h",
    42,
  ])("rejects %p", url => {
    expect(() => getNodeUrl(withNode({ url: url as string }))).toThrow(TonInvalidConfigError);
  });

  it.each(["https://user:secret@h/api/v3", "https://secret@h/api/v3"])(
    "rejects %s without echoing its credentials",
    url => {
      let error: unknown;
      try {
        getNodeUrl(withNode({ url }));
      } catch (caught) {
        error = caught;
      }

      expect(error).toBeInstanceOf(TonInvalidConfigError);
      expect((error as Error).message).not.toContain("secret");
    },
  );
});

describe("getMaxTxQuery", () => {
  it("defaults when unset", () => {
    expect(getMaxTxQuery(mockTonConfig)).toBe(DEFAULT_MAX_TX_QUERY);
  });

  it.each([20, 1000])("accepts %p", maxTxQuery => {
    expect(getMaxTxQuery(withNode({ url: "https://h", maxTxQuery }))).toBe(maxTxQuery);
  });

  it.each([19, 1001, 2.5, "256"])("rejects %p", maxTxQuery => {
    expect(() =>
      getMaxTxQuery(withNode({ url: "https://h", maxTxQuery: maxTxQuery as number })),
    ).toThrow(TonInvalidConfigError);
  });
});

describe("getJettonTransferMaxFee", () => {
  it("defaults when unset", () => {
    expect(getJettonTransferMaxFee(mockTonConfig)).toBe(BigInt(DEFAULT_JETTON_TRANSFER_MAX_FEE));
  });

  it("reads an override", () => {
    expect(getJettonTransferMaxFee(withFees({ jettonTransferMaxFee: 2 }))).toBe(2n);
  });

  it.each([1, 0, -1, 0.5, "100000000"])("rejects %p", jettonTransferMaxFee => {
    expect(() =>
      getJettonTransferMaxFee(withFees({ jettonTransferMaxFee: jettonTransferMaxFee as number })),
    ).toThrow(TonInvalidConfigError);
  });
});

describe("getMinimumRequiredBalance", () => {
  it("defaults when unset", () => {
    expect(getMinimumRequiredBalance(mockTonConfig)).toBe(BigInt(DEFAULT_MINIMUM_REQUIRED_BALANCE));
  });

  it("accepts zero", () => {
    expect(getMinimumRequiredBalance(withFees({ minimumRequiredBalance: 0 }))).toBe(0n);
  });

  it.each([-1, 0.5, "20000000"])("rejects %p", minimumRequiredBalance => {
    expect(() =>
      getMinimumRequiredBalance(
        withFees({ minimumRequiredBalance: minimumRequiredBalance as number }),
      ),
    ).toThrow(TonInvalidConfigError);
  });
});

describe("optional settings", () => {
  it("defaults a setting the remote config unsets with null", () => {
    const unset = withFees({ minimumRequiredBalance: null as unknown as number });

    expect(getMinimumRequiredBalance(unset)).toBe(BigInt(DEFAULT_MINIMUM_REQUIRED_BALANCE));
  });

  const cycle: Record<string, unknown> = Object.create(null);
  cycle.self = cycle;

  it.each([
    ["a bigint", 100n],
    ["an object that cannot be printed", cycle],
  ])("rejects %s with a config error", (_, jettonTransferMaxFee) => {
    expect(() =>
      getJettonTransferMaxFee(
        withFees({ jettonTransferMaxFee: jettonTransferMaxFee as unknown as number }),
      ),
    ).toThrow(TonInvalidConfigError);
  });
});
