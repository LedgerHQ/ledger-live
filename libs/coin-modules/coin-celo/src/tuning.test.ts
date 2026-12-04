import BigNumber from "bignumber.js";
import type { CeloCoinConfig } from "./config";
import { CeloInvalidConfigError } from "./errors";
import { celoCoinConfig } from "./fixtures/config";
import {
  DEFAULT_ENABLE_TOKENS,
  DEFAULT_FEES_SAFETY_BUFFER,
  DEFAULT_GAS_LIMIT_MULTIPLIER,
  DEFAULT_LEDGER_VALIDATOR,
  DEFAULT_REGISTRY_CACHE_TTL_MS,
  DEFAULT_STAKING_FALLBACK_GAS_LIMIT,
  DEFAULT_VOTE_SIGNER_CACHE_TTL_MS,
  DEPRECATED_LEDGER_BY_FIGMENT_GROUP,
  getFeesSafetyBuffer,
  getGasLimitMultiplier,
  getIndexerUrl,
  getLedgerValidator,
  getNodeUri,
  getRegistryCacheTtlMs,
  getStakingFallbackGasLimit,
  getVoteSignerCacheTtlMs,
  isTokensEnabled,
} from "./tuning";

// Merges a patch that may hold values the config type forbids.
const withConfig = (patch: object): CeloCoinConfig => Object.assign({}, celoCoinConfig, patch);

const NOT_A_POSITIVE_INTEGER: [string, unknown][] = [
  ["zero", 0],
  ["a negative number", -1],
  ["a fractional number", 1.5],
  ["NaN", NaN],
  ["Infinity", Infinity],
  ["a numeric string", "4"],
  ["a non-integer string", "abc"],
  ["null", null],
  ["a boolean", true],
];

describe("defaults", () => {
  it("keeps the documented values", () => {
    expect(DEFAULT_GAS_LIMIT_MULTIPLIER).toBe(4);
    expect(DEFAULT_STAKING_FALLBACK_GAS_LIMIT).toBe(1_000_000);
    expect(DEFAULT_FEES_SAFETY_BUFFER).toBe("5000000000000000");
    expect(DEFAULT_ENABLE_TOKENS).toBe(true);
    expect(DEFAULT_REGISTRY_CACHE_TTL_MS).toBe(3_600_000);
    expect(DEFAULT_VOTE_SIGNER_CACHE_TTL_MS).toBe(3_600_000);
    expect(DEFAULT_LEDGER_VALIDATOR).toBe(DEPRECATED_LEDGER_BY_FIGMENT_GROUP);
  });
});

describe("getNodeUri", () => {
  it("returns the configured uri", () => {
    expect(getNodeUri(celoCoinConfig)).toBe(celoCoinConfig.node.uri);
  });

  it.each([
    ["an empty string", ""],
    ["a non-string", 42],
    ["undefined", undefined],
  ])("throws for %s", (_, uri) => {
    const config = withConfig({ node: { type: "external", uri } });
    expect(() => getNodeUri(config)).toThrow(CeloInvalidConfigError);
  });

  it("throws when the node is missing", () => {
    expect(() => getNodeUri(withConfig({ node: undefined }))).toThrow(CeloInvalidConfigError);
  });
});

describe("getIndexerUrl", () => {
  it("returns the configured url", () => {
    expect(getIndexerUrl(celoCoinConfig)).toBe(celoCoinConfig.indexer.url);
  });

  it.each([
    ["an empty string", ""],
    ["a non-string", 42],
    ["undefined", undefined],
  ])("throws for %s", (_, url) => {
    expect(() => getIndexerUrl(withConfig({ indexer: { url } }))).toThrow(CeloInvalidConfigError);
  });

  it("throws when the indexer is missing", () => {
    expect(() => getIndexerUrl(withConfig({ indexer: undefined }))).toThrow(CeloInvalidConfigError);
  });
});

describe("isTokensEnabled", () => {
  it("defaults when absent", () => {
    expect(isTokensEnabled(celoCoinConfig)).toBe(DEFAULT_ENABLE_TOKENS);
  });

  it.each([true, false])("returns %s", enableTokens => {
    expect(isTokensEnabled(withConfig({ enableTokens }))).toBe(enableTokens);
  });

  it.each([
    ["a string", "false"],
    ["a number", 0],
    ["null", null],
  ])("throws for %s", (_, enableTokens) => {
    expect(() => isTokensEnabled(withConfig({ enableTokens }))).toThrow(CeloInvalidConfigError);
  });
});

describe("getGasLimitMultiplier", () => {
  it("defaults when absent", () => {
    expect(getGasLimitMultiplier(celoCoinConfig)).toBe(DEFAULT_GAS_LIMIT_MULTIPLIER);
    expect(getGasLimitMultiplier(withConfig({ fees: {} }))).toBe(DEFAULT_GAS_LIMIT_MULTIPLIER);
  });

  it("returns a valid value", () => {
    expect(getGasLimitMultiplier(withConfig({ fees: { gasLimitMultiplier: 2 } }))).toBe(2);
  });

  it.each(NOT_A_POSITIVE_INTEGER)("throws for %s", (_, gasLimitMultiplier) => {
    expect(() => getGasLimitMultiplier(withConfig({ fees: { gasLimitMultiplier } }))).toThrow(
      CeloInvalidConfigError,
    );
  });
});

describe("getStakingFallbackGasLimit", () => {
  it("defaults when absent", () => {
    expect(getStakingFallbackGasLimit(celoCoinConfig)).toBe(
      BigInt(DEFAULT_STAKING_FALLBACK_GAS_LIMIT),
    );
  });

  it("returns a valid value as a bigint", () => {
    expect(
      getStakingFallbackGasLimit(withConfig({ fees: { stakingFallbackGasLimit: 250000 } })),
    ).toBe(250000n);
  });

  it.each(NOT_A_POSITIVE_INTEGER)("throws for %s", (_, stakingFallbackGasLimit) => {
    expect(() =>
      getStakingFallbackGasLimit(withConfig({ fees: { stakingFallbackGasLimit } })),
    ).toThrow(CeloInvalidConfigError);
  });
});

describe("getFeesSafetyBuffer", () => {
  it("defaults when absent", () => {
    expect(getFeesSafetyBuffer(celoCoinConfig)).toEqual(new BigNumber(DEFAULT_FEES_SAFETY_BUFFER));
  });

  it.each(["0", "1000"])("returns %s", safetyBuffer => {
    expect(getFeesSafetyBuffer(withConfig({ fees: { safetyBuffer } }))).toEqual(
      new BigNumber(safetyBuffer),
    );
  });

  it.each([
    ["a negative integer string", "-1"],
    ["a fractional string", "1.5"],
    ["a non-integer string", "abc"],
    ["an empty string", ""],
    ["a number", 1000],
    ["null", null],
  ])("throws for %s", (_, safetyBuffer) => {
    expect(() => getFeesSafetyBuffer(withConfig({ fees: { safetyBuffer } }))).toThrow(
      CeloInvalidConfigError,
    );
  });
});

describe.each([
  ["getRegistryCacheTtlMs", getRegistryCacheTtlMs, "registryCacheTtlMs", 3_600_000],
  ["getVoteSignerCacheTtlMs", getVoteSignerCacheTtlMs, "voteSignerCacheTtlMs", 3_600_000],
])("%s", (_name, reader, field, defaultValue) => {
  it("defaults when absent", () => {
    expect(reader(celoCoinConfig)).toBe(defaultValue);
  });

  it("returns a valid value", () => {
    const node = { ...celoCoinConfig.node, [field]: 5000 };
    expect(reader(withConfig({ node }))).toBe(5000);
  });

  it.each(NOT_A_POSITIVE_INTEGER)("throws for %s", (_, value) => {
    const node = { ...celoCoinConfig.node, [field]: value };
    expect(() => reader(withConfig({ node }))).toThrow(CeloInvalidConfigError);
  });
});

describe("getLedgerValidator", () => {
  const VALID = "0x4444444444444444444444444444444444444444";

  it("defaults when absent", () => {
    expect(getLedgerValidator(celoCoinConfig)).toBe(DEFAULT_LEDGER_VALIDATOR);
  });

  it("returns a valid address", () => {
    expect(getLedgerValidator(withConfig({ staking: { ledgerValidator: VALID } }))).toBe(VALID);
  });

  it.each([
    ["an empty string", ""],
    ["a short address", "0x1234"],
    ["an address without the prefix", "4444444444444444444444444444444444444444"],
    ["an address with non-hex characters", "0x44444444444444444444444444444444444444zz"],
    ["a non-string", 42],
    ["null", null],
  ])("throws for %s", (_, ledgerValidator) => {
    expect(() => getLedgerValidator(withConfig({ staking: { ledgerValidator } }))).toThrow(
      CeloInvalidConfigError,
    );
  });
});
