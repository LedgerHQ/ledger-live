import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { DEFAULT_LEDGER_VALIDATOR } from "@ledgerhq/coin-sui/tuning";
import { suiConfig } from "./config";
import { suiContext } from "./context";
import { getSuiLedgerValidator } from "./logic";

describe("getSuiLedgerValidator", () => {
  const sui = getCryptoCurrencyById("sui");
  let savedConfig: typeof LiveConfig.instance.config;
  let savedProvider: typeof LiveConfig.instance.provider;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    savedProvider = LiveConfig.instance.provider;
    LiveConfig.setConfig(suiConfig);
    LiveConfig.instance.provider = undefined;
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    LiveConfig.instance.provider = savedProvider;
    jest.restoreAllMocks();
  });

  it("answers the default validator without an override", () => {
    expect(getSuiLedgerValidator(sui)).toBe(DEFAULT_LEDGER_VALIDATOR);
  });

  it("answers the validator of the remote config", () => {
    const validator = `0x${"11".repeat(32)}`;
    LiveConfig.setProvider({ getValueByKey: () => ({ staking: { ledgerValidator: validator } }) });

    expect(getSuiLedgerValidator(sui)).toBe(validator);
  });

  it("logs and answers the default validator when the remote value is invalid", () => {
    const logger = jest.spyOn(suiContext, "logger").mockImplementation(() => {});
    LiveConfig.setProvider({ getValueByKey: () => ({ staking: { ledgerValidator: "nope" } }) });

    expect(getSuiLedgerValidator(sui)).toBe(DEFAULT_LEDGER_VALIDATOR);
    expect(logger).toHaveBeenCalledWith("warn", "sui:ledger-validator-fallback", {
      error: expect.stringContaining("staking.ledgerValidator"),
    });
  });

  it("rethrows an error that is not a config error", () => {
    const missing = new Error("no currency configuration");
    LiveConfig.setProvider({
      getValueByKey: () => {
        throw missing;
      },
    });

    expect(() => getSuiLedgerValidator(sui)).toThrow(missing);
  });
});
