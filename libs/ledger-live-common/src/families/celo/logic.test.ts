import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { DEFAULT_LEDGER_VALIDATOR } from "@ledgerhq/coin-celo/tuning";
import { celoConfig } from "./config";
import { getCeloLedgerValidator } from "./logic";

describe("getCeloLedgerValidator", () => {
  const celo = getCryptoCurrencyById("celo");
  let savedConfig: typeof LiveConfig.instance.config;
  let savedProvider: typeof LiveConfig.instance.provider;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    savedProvider = LiveConfig.instance.provider;
    LiveConfig.setConfig(celoConfig);
    LiveConfig.instance.provider = undefined;
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    LiveConfig.instance.provider = savedProvider;
  });

  it("answers the default group without an override", () => {
    expect(getCeloLedgerValidator(celo)).toBe(DEFAULT_LEDGER_VALIDATOR);
  });

  it("answers the group of the remote config", () => {
    const group = "0x1111111111111111111111111111111111111111";
    LiveConfig.setProvider({ getValueByKey: () => ({ staking: { ledgerValidator: group } }) });

    expect(getCeloLedgerValidator(celo)).toBe(group);
  });

  it("answers the default group when the remote value is invalid", () => {
    LiveConfig.setProvider({ getValueByKey: () => ({ staking: { ledgerValidator: "nope" } }) });

    expect(getCeloLedgerValidator(celo)).toBe(DEFAULT_LEDGER_VALIDATOR);
  });
});
