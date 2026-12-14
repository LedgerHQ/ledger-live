import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import BigNumber from "bignumber.js";
import { celoCoinConfig, createMockContext } from "../../fixtures/config";
import { getValidatorGroups } from "../../network";
import { getCurrentCeloPreloadData, makeHydrate, makePreload } from "../../bridge/preload";

jest.mock("../../network");
const mockedGetValidatorGroups = jest.mocked(getValidatorGroups);

const currency = getCryptoCurrencyById("celo");
const group = { address: "0xgroup", name: "Group", votes: new BigNumber(10) };

describe("makePreload", () => {
  it("fetches the validator groups with the coin config and logs the refresh", async () => {
    mockedGetValidatorGroups.mockResolvedValueOnce([group]);
    const logger = jest.fn();

    const result = await makePreload(createMockContext(undefined, logger))(currency);

    expect(result).toEqual({ validatorGroups: [group] });
    expect(mockedGetValidatorGroups).toHaveBeenCalledWith(celoCoinConfig);
    expect(logger).toHaveBeenCalledWith("celo/preload", "refreshing celo validatorGroups...");
  });

  it("keeps the previous groups and logs the error when the fetch fails", async () => {
    const error = new Error("down");
    mockedGetValidatorGroups.mockRejectedValueOnce(error);
    const logger = jest.fn();

    const result = await makePreload(createMockContext(undefined, logger))(currency);

    expect(result).toEqual({ validatorGroups: getCurrentCeloPreloadData().validatorGroups });
    expect(logger).toHaveBeenCalledWith("celo/preload", "failed to fetch validatorGroups", {
      error,
    });
  });
});

describe("makeHydrate", () => {
  it("stores the hydrated groups and logs their count", () => {
    const logger = jest.fn();

    makeHydrate(createMockContext(undefined, logger))({
      validatorGroups: [{ address: "0xgroup", name: "Group", votes: "10" }],
    });

    expect(getCurrentCeloPreloadData().validatorGroups).toEqual([group]);
    expect(logger).toHaveBeenCalledWith("celo/preload", "hydrate 1 celo validatorGroups");
  });
});
