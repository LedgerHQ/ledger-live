import BigNumber from "bignumber.js";
import { buildTransaction } from "./buildTransaction";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getClaimAccountFixture, getClaimRewardTransactionFixture } from "./fixtures/claimReward";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { fetchNetworkInfo } from "./api/getNetworkInfo";
import { cardanoCoinConfig, cardanoTestnetCoinConfig, createMockContext } from "./fixtures/config";
import { buildPrepareTransaction } from "./prepareTransaction";
import type { Transaction } from "./types";

jest.mock("./api/getNetworkInfo");
const mockFetchNetworkInfo = jest.mocked(fetchNetworkInfo);

// Passing protocolParams on the transaction makes prepareTransaction skip its network fetch.
const baseTransaction = (): Transaction => ({
  family: "cardano",
  recipient:
    "addr_test1qz7jw975stagnvs00wsjny6y6gpazn86yvwcm2vy02j3up7mt68vuzvz4nzgs00x0shrgywvy674v6r2zcs8fxvvq27qfjq8np",
  amount: new BigNumber(0),
  mode: "send",
  poolId: undefined,
  protocolParams: getProtocolParamsFixture(),
});

describe("prepareTransaction", () => {
  const prepareTransaction = buildPrepareTransaction(createMockContext());
  const buildFundedAccount = () => {
    const account = getCardanoAccountFixture({ delegation: undefined });
    account.balance = new BigNumber(100e6);
    account.spendableBalance = new BigNumber(100e6);
    account.cardanoResources.protocolParams = getProtocolParamsFixture();
    return account;
  };

  it.each([
    ["cardano", cardanoCoinConfig],
    ["cardano_testnet", cardanoTestnetCoinConfig],
  ])("reads the protocol params from the %s config at call time", async (id, config) => {
    mockFetchNetworkInfo.mockResolvedValue({ protocolParams: getProtocolParamsFixture() });
    const account = buildFundedAccount();
    account.currency = { ...account.currency, id };

    await prepareTransaction(account, { ...baseTransaction(), protocolParams: undefined });

    expect(mockFetchNetworkInfo).toHaveBeenLastCalledWith(config);
  });

  it("loads the fees and the amount of a send", async () => {
    const prepared = await prepareTransaction(buildFundedAccount(), {
      ...baseTransaction(),
      amount: new BigNumber(2e6),
    });

    expect({ amount: prepared.amount.toString(), feesArePositive: prepared.fees?.gt(0) }).toEqual({
      amount: "2000000",
      feesArePositive: true,
    });
  });

  it("sets the maximum spendable amount for a send max", async () => {
    const prepared = await prepareTransaction(buildFundedAccount(), {
      ...baseTransaction(),
      useAllAmount: true,
    });

    expect({
      amount: prepared.amount.toString(),
      fees: prepared.fees?.toString(),
      total: prepared.amount.plus(prepared.fees ?? 0).toString(),
    }).toEqual({ amount: "99834631", fees: "165369", total: "100000000" });
  });

  it("returns the same result when an already prepared transaction is prepared again or in parallel", async () => {
    const account = buildFundedAccount();
    const transaction = { ...baseTransaction(), amount: new BigNumber(2e6) };

    const first = await prepareTransaction(account, { ...transaction });
    const second = await prepareTransaction(account, { ...first });
    const [parallelA, parallelB] = await Promise.all([
      prepareTransaction(account, { ...transaction }),
      prepareTransaction(account, { ...first }),
    ]);

    expect([second, parallelA, parallelB]).toEqual([first, first, first]);
  });

  it("reports the real network fee, not the whole balance, on a low-balance account with no amount entered (LIVE-33176)", async () => {
    const account = getCardanoAccountFixture({ delegation: undefined });
    account.balance = new BigNumber(1e6);
    account.spendableBalance = new BigNumber(1e6);
    account.cardanoResources.protocolParams = getProtocolParamsFixture();
    account.cardanoResources.utxos = [
      { ...account.cardanoResources.utxos[0], amount: new BigNumber(1e6) },
    ];

    const prepared = await prepareTransaction(account, baseTransaction());

    // Before the fix Typhon's dust guard set the fee to the whole ~1 ADA balance; it must now show
    // the protocol-minimum fee (a few hundred thousand lovelace), well under the balance.
    expect(prepared.amount.toString()).toBe("0");
    expect(prepared.fees?.gt(0)).toBe(true);
    expect(prepared.fees?.lt(1e6)).toBe(true);
  });

  it("reports the fee of the signed body for a vote delegation, including leftover change folded into it", async () => {
    const account = getCardanoAccountFixture({ delegation: undefined });
    account.cardanoResources.protocolParams = getProtocolParamsFixture();
    account.cardanoResources.utxos = [
      { ...account.cardanoResources.utxos[0], amount: new BigNumber(2.5e6) },
    ];

    const prepared = await prepareTransaction(account, {
      ...baseTransaction(),
      recipient: "",
      mode: "voteDelegate",
      voteTarget: { type: "abstain" },
    });

    // 2.5 ADA in, 2 ADA deposit: the remaining 0.5 ADA is below the minimum UTXO and becomes fee.
    expect(prepared.amount.toString()).toBe("0");
    expect(prepared.fees?.toString()).toBe("500000");
  });

  it("reports the fee of the signed body for a pool delegation that keeps its rewards, including leftover change folded into it", async () => {
    const account = getCardanoAccountFixture({
      delegation: {
        status: true,
        deposit: "2000000",
        dRepHex: "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab",
        rewards: new BigNumber(10e6),
      },
    });
    account.cardanoResources.utxos[0].amount = new BigNumber(1e6);

    const prepared = await prepareTransaction(account, {
      ...baseTransaction(),
      recipient: "",
      mode: "delegate",
      poolId: "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549",
    });

    const body = await buildTransaction(account, prepared);
    expect(prepared.fees).toEqual(body.getFee());
    expect(prepared.fees).toEqual(new BigNumber(1e6));
  });

  it("reports the fee of the signed body and no amount for a reward claim", async () => {
    const account = getClaimAccountFixture();
    const transaction = getClaimRewardTransactionFixture({
      fees: undefined,
      amount: new BigNumber(8),
      subAccountId: "left from a token send",
    });
    const body = await buildTransaction(account, transaction);

    const prepared = await prepareTransaction(account, transaction);

    expect(prepared.amount.toString()).toBe("0");
    expect(prepared.fees).toEqual(body.getFee());
  });
});
