import type { CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { CurrencyRegionRestrictedError } from "../../errors";
import { getBridgeApi } from "./bridge";
import {
  assertCurrencyNotRegionRestricted,
  getSettledCurrencyRegionCheck,
  hasCurrencyRegionCheck,
  isRegionRestrictedFailure,
} from "./regionRestriction";

jest.mock("./bridge", () => ({
  getBridgeApi: jest.fn(),
}));

const withRegionProbe = (probe: jest.Mock) =>
  jest
    .mocked(getBridgeApi)
    .mockImplementation(async currency =>
      currency.id === "adi" ? { getCurrencyRegionReadiness: probe } : {},
    );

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
    withRegionProbe(probe);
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

  it("resolves when the family's bridge fails to load", async () => {
    jest.mocked(getBridgeApi).mockRejectedValue(new Error("chunk failed to load"));

    await expect(assertCurrencyNotRegionRestricted(adi)).resolves.toBeUndefined();
  });
});

describe("hasCurrencyRegionCheck", () => {
  beforeEach(() => {
    withRegionProbe(jest.fn());
  });

  it("is true for a currency with a region probe only", async () => {
    await expect(hasCurrencyRegionCheck(getCryptoCurrencyById("adi"))).resolves.toBe(true);
    await expect(hasCurrencyRegionCheck(getCryptoCurrencyById("ethereum"))).resolves.toBe(false);
    await expect(hasCurrencyRegionCheck(getCryptoCurrencyById("sei_evm"))).resolves.toBe(false);
  });

  it("returns the same promise for a currency on every call", () => {
    const polygon = getCryptoCurrencyById("polygon");

    expect(hasCurrencyRegionCheck(polygon)).toBe(hasCurrencyRegionCheck(polygon));
  });

  it("marks the settled promise so React's use() reads it without suspending", async () => {
    const check = hasCurrencyRegionCheck(getCryptoCurrencyById("adi"));
    await check;

    expect(check).toMatchObject({ status: "fulfilled", value: true });
  });

  it("gives the settled answer synchronously, and nothing before it settles", async () => {
    const avalanche = getCryptoCurrencyById("avalanche_c_chain");
    const adi = getCryptoCurrencyById("adi");

    const pending = hasCurrencyRegionCheck(avalanche);
    expect(getSettledCurrencyRegionCheck(avalanche)).toBeUndefined();
    await pending;
    await hasCurrencyRegionCheck(adi);

    expect(getSettledCurrencyRegionCheck(avalanche)).toBe(false);
    expect(getSettledCurrencyRegionCheck(adi)).toBe(true);
  });

  it("counts a bridge that fails to load as no check, and keeps that answer", async () => {
    const bsc = getCryptoCurrencyById("bsc");
    jest
      .mocked(getBridgeApi)
      .mockClear()
      .mockRejectedValueOnce(new Error("chunk failed to load"))
      .mockResolvedValueOnce({ getCurrencyRegionReadiness: jest.fn() });

    await expect(hasCurrencyRegionCheck(bsc)).resolves.toBe(false);
    await expect(hasCurrencyRegionCheck(bsc)).resolves.toBe(false);
    expect(getBridgeApi).toHaveBeenCalledTimes(1);
  });
});
