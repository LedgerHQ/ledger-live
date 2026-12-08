import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LEDGER_VALIDATORS } from "@ledgerhq/coin-cardano/tuning";
import { cardanoConfig } from "./config";
import { cardanoDefaults } from "@ledgerhq/coin-cardano/config";
import { getLedgerPoolIds, getPoolPageSize, MIN_POOL_LIST_PAGE_SIZE } from "./staking";

describe("getLedgerPoolIds", () => {
  const cardano = getCryptoCurrencyById("cardano");
  let savedConfig: typeof LiveConfig.instance.config;
  let savedProvider: typeof LiveConfig.instance.provider;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    savedProvider = LiveConfig.instance.provider;
    LiveConfig.setConfig(cardanoConfig);
    LiveConfig.instance.provider = undefined;
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    LiveConfig.instance.provider = savedProvider;
  });

  it("answers the Ledger pools without an override", () => {
    expect(getLedgerPoolIds(cardano)).toEqual(LEDGER_VALIDATORS);
  });

  it("answers the pool ids of the remote config, not merged with the Ledger pools", () => {
    const poolIds = ["0f292fcaa02b8b2f9b3c8f9fd8e0bb21abedb692a6d5058df3ef2735"];
    LiveConfig.setProvider({
      getValueByKey: () => ({ staking: { ledgerValidators: poolIds } }),
    });

    expect(getLedgerPoolIds(cardano)).toEqual(poolIds);
  });

  it("answers the Ledger pools when the remote list is invalid", () => {
    LiveConfig.setProvider({
      getValueByKey: () => ({ staking: { ledgerValidators: [] } }),
    });

    expect(getLedgerPoolIds(cardano)).toEqual(LEDGER_VALIDATORS);
  });
});

describe("getPoolPageSize", () => {
  const cardano = getCryptoCurrencyById("cardano");
  let savedConfig: typeof LiveConfig.instance.config;
  let savedProvider: typeof LiveConfig.instance.provider;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    savedProvider = LiveConfig.instance.provider;
    LiveConfig.setConfig(cardanoConfig);
    LiveConfig.instance.provider = undefined;
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    LiveConfig.instance.provider = savedProvider;
  });

  it("answers the configured page size", () => {
    LiveConfig.setProvider({ getValueByKey: () => ({ validators: { batchSize: 25 } }) });

    expect(getPoolPageSize(cardano)).toBe(25);
  });

  it("answers the registered page size when the remote one is invalid", () => {
    LiveConfig.setProvider({ getValueByKey: () => ({ validators: { batchSize: 0 } }) });

    expect(getPoolPageSize(cardano)).toBe(cardanoDefaults.cardano.validators.batchSize);
  });

  it("answers the smallest page that still fills the pool list", () => {
    LiveConfig.setProvider({
      getValueByKey: () => ({ validators: { batchSize: MIN_POOL_LIST_PAGE_SIZE } }),
    });

    expect(getPoolPageSize(cardano)).toBe(MIN_POOL_LIST_PAGE_SIZE);
  });

  it("answers the registered page size when the remote one cannot fill the pool list", () => {
    LiveConfig.setProvider({
      getValueByKey: () => ({ validators: { batchSize: MIN_POOL_LIST_PAGE_SIZE - 1 } }),
    });

    expect(getPoolPageSize(cardano)).toBe(cardanoDefaults.cardano.validators.batchSize);
  });
});
