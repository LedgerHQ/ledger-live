import BigNumber from "bignumber.js";
import { CardanoNotEnoughFunds, CardanoVoteDelegationRequired } from "../errors";
import { getCardanoAccountFixture } from "../fixtures/accounts";
import { getDelegationFixture } from "../fixtures/delegation";
import { getProtocolParamsFixture } from "../fixtures/protocolParams";
import type { Transaction } from "../types";
import { getUndelegateTransactionStatus } from "./undelegate";

const transaction: Transaction = {
  family: "cardano",
  recipient: "",
  amount: new BigNumber(0),
  fees: new BigNumber(200_000),
  mode: "undelegate",
  poolId: undefined,
  protocolParams: getProtocolParamsFixture(),
};

const statusWith = (dRepHex: string | undefined, rewards: number) =>
  getUndelegateTransactionStatus(
    getCardanoAccountFixture({
      delegation: getDelegationFixture({ dRepHex, rewards: new BigNumber(rewards) }),
    }),
    transaction,
  );

describe("getUndelegateTransactionStatus", () => {
  it("requires a vote delegation to withdraw the rewards", async () => {
    const { errors } = await statusWith(undefined, 5e6);

    expect(errors.amount).toBeInstanceOf(CardanoVoteDelegationRequired);
  });

  it.each([
    ["a vote delegation", "2", 5e6],
    ["no rewards", undefined, 0],
  ])("accepts an account with %s", async (_name, dRepHex, rewards) => {
    const { errors } = await statusWith(dRepHex, rewards);

    expect(errors).toEqual({});
  });

  it("reports missing funds when the account has rewards but no UTXO to spend", async () => {
    const account = getCardanoAccountFixture({
      delegation: getDelegationFixture({ dRepHex: "2", rewards: new BigNumber(5e6) }),
      utxos: [],
    });

    const { errors } = await getUndelegateTransactionStatus(account, transaction);

    expect(errors.amount).toBeInstanceOf(CardanoNotEnoughFunds);
  });
});
