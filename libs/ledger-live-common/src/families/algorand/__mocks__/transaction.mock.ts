import type { AlgorandContext } from "@ledgerhq/coin-algorand/config";
import { AlgoTransactionType, type AlgoTransaction } from "@ledgerhq/coin-algorand/network";
import BigNumber from "bignumber.js";
import { ASA_ID } from "./asa.mock";

export const ALICE = "ALICE_ADDRESS";

export const context = {
  config: async () => ({ node: "https://node.test", indexer: "https://indexer.test" }),
  logger: jest.fn(),
} as unknown as AlgorandContext;

export function makeTransaction(fields: Partial<AlgoTransaction>): AlgoTransaction {
  return {
    id: "TX",
    rootId: "TX",
    timestamp: "1700000000",
    round: 1000,
    senderAddress: ALICE,
    senderRewards: new BigNumber(0),
    recipientRewards: new BigNumber(0),
    closeRewards: undefined,
    closeAmount: undefined,
    fee: new BigNumber(1000),
    feesPayer: ALICE,
    note: "",
    type: AlgoTransactionType.PAYMENT,
    details: undefined,
    ...fields,
  };
}

type TransferFields = Omit<Partial<AlgoTransaction>, "closeAmount"> & {
  to: string;
  amount: number;
  closeTo?: string;
  closeAmount?: number;
};

export function makePayment({
  to,
  amount,
  closeTo,
  closeAmount,
  ...fields
}: TransferFields): AlgoTransaction {
  const details = {
    amount: new BigNumber(amount),
    recipientAddress: to,
    closeAmount: typeof closeAmount === "number" ? new BigNumber(closeAmount) : undefined,
    closeToAddress: closeTo,
  };

  return makeTransaction({ details, ...fields });
}

export function makeAssetTransfer({
  to,
  amount,
  closeTo,
  closeAmount,
  ...fields
}: TransferFields): AlgoTransaction {
  const details = {
    assetId: ASA_ID,
    assetAmount: new BigNumber(amount),
    assetRecipientAddress: to,
    assetSenderAddress: undefined,
    assetCloseToAddress: closeTo,
    assetCloseAmount: typeof closeAmount === "number" ? new BigNumber(closeAmount) : undefined,
  };

  return makeTransaction({ type: AlgoTransactionType.ASSET_TRANSFER, details, ...fields });
}
