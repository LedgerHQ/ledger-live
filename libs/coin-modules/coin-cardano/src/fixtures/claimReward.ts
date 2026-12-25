import BigNumber from "bignumber.js";
import type {
  CardanoAccount,
  CardanoDelegation,
  CardanoOutput,
  Token,
  Transaction,
} from "../types";
import { getCardanoAccountFixture } from "./accounts";
import { getDelegationFixture } from "./delegation";
import { getProtocolParamsFixture } from "./protocolParams";

export const getClaimRewardTransactionFixture = (over: Partial<Transaction> = {}): Transaction => ({
  family: "cardano",
  recipient: "",
  amount: new BigNumber(0),
  fees: new BigNumber(0),
  mode: "claimReward",
  poolId: undefined,
  protocolParams: getProtocolParamsFixture(),
  ...over,
});

/** An account that votes Abstain, with one UTXO per given amount. */
export function getClaimAccountFixture({
  utxos = [{ amount: 100e6 }],
  rewards = 5e6,
  delegation = {},
}: {
  utxos?: Array<{ amount: number; tokens?: Token[] }>;
  rewards?: number;
  delegation?: Partial<CardanoDelegation>;
} = {}): CardanoAccount {
  const account = getCardanoAccountFixture({
    delegation: getDelegationFixture({
      dRepHex: "2",
      rewards: new BigNumber(rewards),
      ...delegation,
    }),
  });
  const [template] = account.cardanoResources.utxos;
  account.cardanoResources.utxos = utxos.map(({ amount, tokens = [] }, index): CardanoOutput => ({
    ...template,
    index,
    amount: new BigNumber(amount),
    tokens,
  }));
  account.cardanoResources.protocolParams = getProtocolParamsFixture();
  return account;
}
