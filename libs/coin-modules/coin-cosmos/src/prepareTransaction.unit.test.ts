import network from "@ledgerhq/live-network/network";
import BigNumber from "bignumber.js";
import { messageParamsFromTransaction } from "./buildTransaction";
import cosmosCoinConfig from "./config";
import { cosmosDefaultsFor } from "./test/cosmosDefaults";
import { getEstimatedFees } from "./prepareTransaction";
import { CosmosAccount, Transaction } from "./types";

jest.mock("@ledgerhq/live-network/network");

const account = {
  id: "accountId",
  freshAddress: "cosmos1testaddress",
  currency: { id: "cosmos", units: [{}, { code: "atom" }] },
  spendableBalance: new BigNumber("1000000000"),
  seedIdentifier: "seedIdentifier",
} as CosmosAccount;
const transaction = {
  mode: "send",
  recipient: "cosmosrecipientaddress",
  amount: new BigNumber("1000000"),
  memoType: "text",
  memoValue: "test memo",
  useAllAmount: false,
} as unknown as Transaction;

describe("getEstimatedFees", () => {
  beforeAll(() => {
    cosmosCoinConfig.setCoinConfig(cosmosDefaultsFor);
  });

  it("should return gas higher than estimate", async () => {
    const gasSimulationMock = 42000;
    // @ts-expect-error method is mocked
    network.mockResolvedValue({
      data: {
        gas_info: {
          gas_used: gasSimulationMock,
        },
      },
    });
    const { gasWanted } = await getEstimatedFees(
      cosmosCoinConfig.getCoinConfig("cosmos"),
      messageParamsFromTransaction(account, transaction),
    );
    expect(gasWanted.gt(new BigNumber(gasSimulationMock))).toEqual(true);
  });

  it("should calculate fees for a transaction", async () => {
    // @ts-expect-error method is mocked
    network.mockResolvedValue({
      data: {
        gas_info: {
          gas_used: 42000,
        },
      },
    });
    const { gasWantedFees, gasWanted } = await getEstimatedFees(
      cosmosCoinConfig.getCoinConfig("cosmos"),
      messageParamsFromTransaction(account, transaction),
    );
    expect(gasWantedFees.gt(0)).toEqual(true);
    expect(gasWanted.gt(0)).toEqual(true);
  });
});

describe("getEstimatedFees when the simulation fails", () => {
  beforeAll(() => {
    cosmosCoinConfig.setCoinConfig(cosmosDefaultsFor);
  });

  it("falls back to the chain's default gas, amplified like a simulated one", async () => {
    // @ts-expect-error method is mocked
    network.mockResolvedValue({ data: { gas_info: { gas_used: 0 } } });

    const { gasWanted, gasWantedFees } = await getEstimatedFees(
      cosmosCoinConfig.getCoinConfig("cosmos"),
      messageParamsFromTransaction(account, transaction),
    );

    // gasWanted = ceil(defaultGas(100000) * COSMOS_GAS_AMPLIFIER(1.3))
    expect(gasWanted).toEqual(new BigNumber(130000));
    expect(gasWantedFees.gt(0)).toBe(true);
  });
});
