import { DeviceModelId } from "@ledgerhq/device-management-kit";
import {
  DEFAULT_RECEIVE_FAMILY_CONFIG,
  resolveReceiveFamilyConfig,
} from "../resolveReceiveFamilyConfig";

describe("resolveReceiveFamilyConfig", () => {
  it("returns the defaults when the currency has no family config", () => {
    expect(resolveReceiveFamilyConfig({ currencyId: "ethereum", excludedCurrencyIds: [] })).toEqual(
      DEFAULT_RECEIVE_FAMILY_CONFIG,
    );
  });

  it("supports a family with no notice by default", () => {
    expect(DEFAULT_RECEIVE_FAMILY_CONFIG).toEqual({ isSupported: true, notices: [] });
  });

  it("merges the family config onto the defaults", () => {
    const config = resolveReceiveFamilyConfig({
      currencyId: "bitcoin",
      familyConfig: { notices: ["utxo", "taproot"] },
      excludedCurrencyIds: [],
    });

    expect(config).toEqual({ isSupported: true, notices: ["utxo", "taproot"] });
  });

  it("keeps the device models the family cannot verify on", () => {
    const config = resolveReceiveFamilyConfig({
      currencyId: "aptos",
      familyConfig: { unsupportedDeviceModelIds: [DeviceModelId.NANO_S] },
      excludedCurrencyIds: [],
    });

    expect(config.unsupportedDeviceModelIds).toEqual([DeviceModelId.NANO_S]);
  });

  it("sends an excluded currency to the legacy flow", () => {
    const config = resolveReceiveFamilyConfig({
      currencyId: "tron",
      familyConfig: { notices: ["tronInactiveAccount"] },
      excludedCurrencyIds: ["tron"],
    });

    expect(config).toEqual({ isSupported: false, notices: ["tronInactiveAccount"] });
  });

  it("sends an excluded currency to the legacy flow even when its config supports it", () => {
    const config = resolveReceiveFamilyConfig({
      currencyId: "tron",
      familyConfig: { isSupported: true },
      excludedCurrencyIds: ["tron"],
    });

    expect(config.isSupported).toBe(false);
  });

  it("keeps a currency supported when another currency is excluded", () => {
    const config = resolveReceiveFamilyConfig({
      currencyId: "bitcoin",
      excludedCurrencyIds: ["tron"],
    });

    expect(config.isSupported).toBe(true);
  });
});
