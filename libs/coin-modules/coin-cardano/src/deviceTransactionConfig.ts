import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import {
  getAccountCurrency,
  getMainAccount,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import type { CommonDeviceTransactionField as DeviceTransactionField } from "@ledgerhq/ledger-wallet-framework/transaction/common";
import { Account, AccountLike } from "@ledgerhq/types-live";
import { utils as TyphonUtils } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { decodeTokenAssetId, decodeTokenCurrencyId } from "./buildSubAccounts";
import { CARDANO_MAX_SUPPLY } from "./constants";
import {
  decodeTokenName,
  getAccountStakeCredential,
  getBech32PoolId,
  getBipPathString,
} from "./logic";
import { normalizeVoteTarget, type VoteTarget } from "./logic/voteTarget";
import { CardanoAccount, Transaction, TransactionStatus } from "./types";

/** The DRep value as the Cardano app (8.0.10+) renders it. */
function getDeviceDRepLabel(target: VoteTarget): string {
  switch (target.type) {
    case "drep":
      return target.dRepId;
    case "abstain":
      return "Abstain";
    case "noConfidence":
      return "No Confidence";
  }
}

function getStakingKeyField(account: Account): DeviceTransactionField {
  const stakeCredential = getAccountStakeCredential(account.xpub as string, account.index);
  return {
    type: "text",
    label: "Staking key",
    value: getBipPathString({
      account: stakeCredential.path.account,
      chain: stakeCredential.path.chain,
      index: stakeCredential.path.index,
    }),
  };
}

function getVoteDelegateFields(
  account: Account,
  transaction: Transaction,
  status: TransactionStatus,
): DeviceTransactionField[] {
  const fields: DeviceTransactionField[] = [getStakingKeyField(account)];
  if (status.deposit) {
    fields.push({
      type: "text",
      label: "Deposit",
      value: formatCurrencyUnit(getAccountCurrency(account).units[0], status.deposit, {
        showCode: true,
        disableRounding: true,
      }),
    });
  }
  fields.push({
    type: "text",
    label: "DRep",
    value: getDeviceDRepLabel(normalizeVoteTarget(transaction.voteTarget)),
  });
  return fields;
}

async function getDeviceTransactionConfig({
  account,
  transaction,
  parentAccount,
  status,
}: {
  account: AccountLike;
  parentAccount: Account | null | undefined;
  transaction: Transaction;
  status: TransactionStatus;
}): Promise<Array<DeviceTransactionField>> {
  const { mode } = transaction;
  const fields: DeviceTransactionField[] = [];
  const mainAccount = getMainAccount(account, parentAccount);
  const cardanoResources = (mainAccount as CardanoAccount).cardanoResources;

  // The status of a vote or a claim rebuilds the body it signs, so its fee is the signed one.
  const usesStatusFee = mode === "voteDelegate" || mode === "claimReward";
  const fees = usesStatusFee ? status.estimatedFees : transaction.fees;
  if (fees) {
    fields.push({
      type: "text",
      label: "Transaction Fee",
      value: formatCurrencyUnit(getAccountCurrency(mainAccount).units[0], fees, {
        showCode: true,
        disableRounding: true,
      }),
    });
  }

  if (mode === "send") {
    if (account.type === "TokenAccount") {
      const { assetId } = decodeTokenCurrencyId(account.token.id);
      const { policyId, assetName } = decodeTokenAssetId(assetId);
      const transactionAmount = transaction.useAllAmount ? account.balance : transaction.amount;

      const tokensToSend = [
        {
          policyId,
          assetName,
          amount: transactionAmount,
        },
      ];

      const recipient = TyphonUtils.getAddressFromString(transaction.recipient);
      const requiredMinAdaForTokens = TyphonUtils.calculateMinUtxoAmountBabbage(
        {
          address: recipient,
          amount: new BigNumber(CARDANO_MAX_SUPPLY),
          tokens: tokensToSend,
        },
        new BigNumber(cardanoResources.protocolParams.utxoCostPerByte),
      );
      fields.push({
        type: "text",
        label: "ADA",
        value: formatCurrencyUnit(
          getAccountCurrency(mainAccount).units[0],
          requiredMinAdaForTokens,
          {
            showCode: true,
            disableRounding: true,
          },
        ),
      });
      fields.push({
        type: "text",
        label: "Token Name",
        value: decodeTokenName(assetName),
      });
      fields.push({
        type: "amount",
        label: "Amount",
        value: formatCurrencyUnit(getAccountCurrency(account).units[0], transactionAmount, {
          showCode: true,
          disableRounding: true,
        }),
      });
    } else if (account.type === "Account") {
      fields.push({
        type: "amount",
        label: "Amount",
        value: formatCurrencyUnit(getAccountCurrency(account).units[0], transaction.amount, {
          showCode: true,
          disableRounding: true,
        }),
      });
    }
  } else if (mode === "delegate" && account.type === "Account") {
    fields.push(getStakingKeyField(account));
    fields.push({
      type: "text",
      label: "Delegate stake to",
      value: getBech32PoolId(transaction.poolId as string, account.currency.id),
    });
  } else if (mode === "voteDelegate" && account.type === "Account") {
    fields.push(...getVoteDelegateFields(account, transaction, status));
  } else if (mode === "undelegate" && account.type === "Account") {
    fields.push(getStakingKeyField(account));
  }

  return fields;
}

export default getDeviceTransactionConfig;
