import { cardanoDefaults, type CardanoCoinConfig } from "@ledgerhq/coin-cardano/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCurrencyConfiguration } from "../../config";
import { cardanoConfig, getCardanoCoinConfig } from "./config";

const resolveRange = (appRange?: number) =>
  getCardanoCoinConfig(getCurrencyConfiguration<CardanoCoinConfig>("cardano"), appRange)
    .keychainObservableRange;

const useRemoteRange = (keychainObservableRange: number) =>
  LiveConfig.setProvider({ getValueByKey: () => ({ keychainObservableRange }) });

const useDeveloperRange = (keychainObservableRange: number) =>
  LiveConfig.setOverride("config_currency_cardano", { keychainObservableRange });

describe("getCardanoCoinConfig", () => {
  beforeEach(() => {
    LiveConfig.setConfig(cardanoConfig);
    LiveConfig.setAllOverrides({});
    LiveConfig.instance.provider = undefined;
  });

  it("keeps the default when nothing else sets the gap limit", () => {
    expect(resolveRange()).toBe(cardanoDefaults.cardano.keychainObservableRange);
  });

  it("prefers the remote value to the default", () => {
    useRemoteRange(30);

    expect(resolveRange()).toBe(30);
  });

  it("prefers the developer override to the remote value", () => {
    useRemoteRange(30);
    useDeveloperRange(40);

    expect(resolveRange()).toBe(40);
  });

  it("prefers the application value to the developer override", () => {
    useRemoteRange(30);
    useDeveloperRange(40);

    expect(resolveRange(50)).toBe(50);
  });

  it.each([undefined, 0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "ignores the application value %s",
    appRange => {
      useDeveloperRange(40);

      expect(resolveRange(appRange)).toBe(40);
    },
  );

  it("leaves the resolved configuration untouched", () => {
    const resolved = getCurrencyConfiguration<CardanoCoinConfig>("cardano");

    getCardanoCoinConfig(resolved, 50);

    expect(resolved.keychainObservableRange).toBe(20);
  });
});
