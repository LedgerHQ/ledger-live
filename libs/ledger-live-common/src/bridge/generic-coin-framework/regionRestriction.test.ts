import type { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { CurrencyRegionRestrictedError } from "../../errors";
import { getCurrencyRegionReadiness } from "../../families/evm/bridge/api";
import {
  assertCurrencyNotRegionRestricted,
  hasCurrencyRegionCheck,
  isRegionRestrictedFailure,
} from "./regionRestriction";

jest.mock("../../families/evm/bridge/api", () => ({
  getCurrencyRegionReadiness: jest.fn(),
}));

const config = (values: Partial<CurrencyConfig>) => values as CurrencyConfig;

describe("isRegionRestrictedFailure", () => {
  it("recognises the compliance page answering the replayed request", () => {
    expect(
      isRegionRestrictedFailure({ status: 405 }, config({ checkRegionRestriction: true })),
    ).toBe(true);
  });

  it("ignores the same status for a currency the config did not opt in", () => {
    expect(isRegionRestrictedFailure({ status: 405 }, config({}))).toBe(false);
  });

  it("ignores other failures of an opted-in currency", () => {
    const optedIn = config({ checkRegionRestriction: true });

    expect(isRegionRestrictedFailure({ status: 500 }, optedIn)).toBe(false);
    expect(isRegionRestrictedFailure(new Error("network down"), optedIn)).toBe(false);
    expect(isRegionRestrictedFailure(undefined, optedIn)).toBe(false);
  });

  it("ignores a currency with no configuration at all", () => {
    expect(isRegionRestrictedFailure({ status: 405 }, undefined)).toBe(false);
  });
});

describe("assertCurrencyNotRegionRestricted", () => {
  const adi = getCryptoCurrencyById("adi");
  const ethereum = getCryptoCurrencyById("ethereum");
  const probe = jest.fn();

  beforeEach(() => {
    probe.mockReset();
    jest
      .mocked(getCurrencyRegionReadiness)
      .mockImplementation(id => (id === "adi" ? probe : undefined));
  });

  it("rejects with the region error carrying the currency name when the probe says geoRestricted", async () => {
    probe.mockResolvedValue({ ready: false, reason: "geoRestricted" });

    const failure = assertCurrencyNotRegionRestricted(adi);

    await expect(failure).rejects.toBeInstanceOf(CurrencyRegionRestrictedError);
    await expect(failure).rejects.toMatchObject({ currencyName: adi.name });
    expect(probe).toHaveBeenCalledWith(adi);
  });

  it("resolves when the probe is ready", async () => {
    probe.mockResolvedValue({ ready: true });

    await expect(assertCurrencyNotRegionRestricted(adi)).resolves.toBeUndefined();
  });

  it("resolves when the probe is not ready for another reason", async () => {
    probe.mockResolvedValue({ ready: false, reason: "activationRequired" });

    await expect(assertCurrencyNotRegionRestricted(adi)).resolves.toBeUndefined();
  });

  it("resolves when the explorer and the rpc both fail", async () => {
    probe.mockRejectedValue(new Error("explorer and rpc down"));

    await expect(assertCurrencyNotRegionRestricted(adi)).resolves.toBeUndefined();
  });

  it("resolves without probing a currency that has no region probe", async () => {
    await expect(assertCurrencyNotRegionRestricted(ethereum)).resolves.toBeUndefined();
    expect(probe).not.toHaveBeenCalled();
  });
});

describe("hasCurrencyRegionCheck", () => {
  beforeEach(() => {
    jest
      .mocked(getCurrencyRegionReadiness)
      .mockImplementation(id => (id === "adi" ? jest.fn() : undefined));
  });

  it("is true for a currency with a region probe only", () => {
    expect(hasCurrencyRegionCheck(getCryptoCurrencyById("adi"))).toBe(true);
    expect(hasCurrencyRegionCheck(getCryptoCurrencyById("ethereum"))).toBe(false);
    expect(hasCurrencyRegionCheck(getCryptoCurrencyById("sei_evm"))).toBe(false);
  });
});
