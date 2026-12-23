import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getDRep as getDRepByConfig } from "@ledgerhq/coin-cardano/logic/dReps";
import { cardanoDefaults } from "@ledgerhq/coin-cardano/config";
import { currencyDefaultsToLiveConfig } from "../../config";
import { cardanoConfig } from "./config";
import { clearDRepCache, getDRep } from "./drep";

jest.mock("@ledgerhq/coin-cardano/logic/dReps", () => ({
  ...jest.requireActual("@ledgerhq/coin-cardano/logic/dReps"),
  getDRep: jest.fn(),
}));

const lookup = jest.mocked(getDRepByConfig);

const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";
const dRep = { dRepId: DREP_ID, name: "Army of Spies", retired: false };

describe("getDRep", () => {
  const cardano = getCryptoCurrencyById("cardano");
  const cardanoTestnet = getCryptoCurrencyById("cardano_testnet");
  let savedConfig: typeof LiveConfig.instance.config;

  beforeEach(() => {
    savedConfig = LiveConfig.instance.config;
    LiveConfig.setConfig(cardanoConfig);
    jest.useFakeTimers();
  });

  afterEach(() => {
    LiveConfig.setConfig(savedConfig);
    jest.useRealTimers();
    jest.resetAllMocks();
    clearDRepCache();
  });

  it("looks the DRep up with the coin config of the currency", async () => {
    lookup.mockResolvedValue(dRep);

    expect(await getDRep(cardano, DREP_ID)).toBe(dRep);
    expect(lookup).toHaveBeenCalledWith(expect.objectContaining(cardanoDefaults.cardano), DREP_ID);
  });

  it("answers a second call for the same DRep from memory, whatever the letter case of the ID", async () => {
    lookup.mockResolvedValue(dRep);

    await getDRep(cardano, DREP_ID);
    await getDRep(cardano, DREP_ID.toUpperCase());

    expect(lookup).toHaveBeenCalledTimes(1);
  });

  it("keeps the answers of two currencies apart", async () => {
    lookup.mockResolvedValue(dRep);

    await getDRep(cardano, DREP_ID);
    await getDRep(cardanoTestnet, DREP_ID);

    expect(lookup).toHaveBeenCalledTimes(2);
  });

  it("asks the backend again after the coin config moves to another API", async () => {
    lookup.mockResolvedValue(dRep);

    await getDRep(cardano, DREP_ID);
    LiveConfig.setConfig(
      currencyDefaultsToLiveConfig({
        ...cardanoDefaults,
        cardano: { ...cardanoDefaults.cardano, api: { url: "https://other.example/api" } },
      }),
    );
    await getDRep(cardano, DREP_ID);

    expect(lookup).toHaveBeenCalledTimes(2);
    expect(lookup).toHaveBeenLastCalledWith(
      expect.objectContaining({ api: { url: "https://other.example/api" } }),
      DREP_ID,
    );
  });

  it("asks the backend again once the answer has expired", async () => {
    lookup.mockResolvedValue(dRep);

    await getDRep(cardano, DREP_ID);
    jest.advanceTimersByTime(5 * 60 * 1000 + 1);
    await getDRep(cardano, DREP_ID);

    expect(lookup).toHaveBeenCalledTimes(2);
  });

  it("does not keep a failure", async () => {
    lookup.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(dRep);

    await expect(getDRep(cardano, DREP_ID)).rejects.toThrow("boom");

    expect(await getDRep(cardano, DREP_ID)).toBe(dRep);
  });

  it("rejects an invalid ID without calling the backend", async () => {
    await expect(getDRep(cardano, "drep1invalid")).rejects.toThrow();
    expect(lookup).not.toHaveBeenCalled();
  });
});
