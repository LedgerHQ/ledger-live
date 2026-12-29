import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { OperationType } from "@ledgerhq/types-live";
import { types as TyphonTypes, Transaction as TyphonTransaction } from "@stricahq/typhonjs";
import ShelleyTypeAddress from "@stricahq/typhonjs/dist/address/ShelleyTypeAddress";
import { HashType } from "@stricahq/typhonjs/dist/types";
import BigNumber from "bignumber.js";
import { MEMO_LABEL } from "./constants";
import { getAccountStakeCredential, getOperationType } from "./logic";
import {
  ABSTAIN_VOTE_TARGET,
  formatDRepId,
  NO_CONFIDENCE_VOTE_TARGET,
  type VoteTarget,
} from "./logic/voteTarget";
import {
  CardanoAccount,
  CardanoOperation,
  CardanoOperationExtra,
  CardanoResources,
  Transaction,
} from "./types";

function toVoteTarget(dRep: TyphonTypes.DRep): VoteTarget {
  switch (dRep.type) {
    case TyphonTypes.DRepType.ABSTAIN:
      return ABSTAIN_VOTE_TARGET;
    case TyphonTypes.DRepType.NO_CONFIDENCE:
      return NO_CONFIDENCE_VOTE_TARGET;
    case TyphonTypes.DRepType.ADDRESS:
    case TyphonTypes.DRepType.SCRIPT:
      if (!dRep.key) throw new Error("Missing DRep key");
      return {
        type: "drep",
        dRepId: formatDRepId({
          type: dRep.type === TyphonTypes.DRepType.ADDRESS ? "keyHash" : "scriptHash",
          hash: dRep.key.toString("hex"),
        }),
      };
    default:
      throw new Error(`DRep type ${dRep.type} not supported`);
  }
}

// A pool delegation may carry an automatic Abstain vote certificate: it keeps its own type.
function getOptimisticOperationType(
  certificates: TyphonTypes.Certificate[],
  hasWalletVoteDelegation: boolean,
  valueChange: BigNumber,
  fees: BigNumber,
  withdrawsRewards: boolean,
): OperationType {
  if (certificates.some(c => c.type === TyphonTypes.CertificateType.STAKE_DELEGATION)) {
    return "DELEGATE";
  }
  if (certificates.some(c => c.type === TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION)) {
    return "UNDELEGATE";
  }
  if (hasWalletVoteDelegation) return "DELEGATE_VOTE";
  return getOperationType({ valueChange, fees, withdrawsRewards });
}

export const buildOptimisticOperation = (
  account: CardanoAccount,
  unsignedTransaction: TyphonTransaction,
  transaction: Transaction,
): CardanoOperation => {
  const cardanoResources = account.cardanoResources as CardanoResources;
  const accountCreds = new Set(
    [...cardanoResources.externalCredentials, ...cardanoResources.internalCredentials].map(
      cred => cred.key,
    ),
  );
  const stakeCredential = getAccountStakeCredential(account.xpub as string, account.index);
  const protocolParams = account.cardanoResources.protocolParams;

  const accountInput = unsignedTransaction
    .getInputs()
    .reduce(
      (total, i) =>
        accountCreds.has(i.address.paymentCredential.hash.toString("hex"))
          ? total.plus(i.amount)
          : total.plus(0),
      new BigNumber(0),
    );

  const accountOutput = unsignedTransaction
    .getOutputs()
    .reduce(
      (total, o) =>
        o.address instanceof ShelleyTypeAddress &&
        accountCreds.has(o.address.paymentCredential.hash.toString("hex"))
          ? total.plus(o.amount)
          : total.plus(0),
      new BigNumber(0),
    );

  const txCertificates = unsignedTransaction.getCertificates();
  const stakeRegistrationCertificates: Array<TyphonTypes.StakeRegistrationCertificate> = [];
  const stakeDeRegistrationCertificates: Array<TyphonTypes.StakeDeRegistrationCertificate> = [];
  const stakeRegConwayCertificates: Array<TyphonTypes.StakeKeyRegistrationCertificate> = [];
  const stakeDeRegConwayCertificates: Array<TyphonTypes.StakeKeyDeRegistrationCertificate> = [];

  txCertificates.forEach(c => {
    switch (c.type) {
      case TyphonTypes.CertificateType.STAKE_REGISTRATION:
        stakeRegistrationCertificates.push(c);
        break;
      case TyphonTypes.CertificateType.STAKE_DE_REGISTRATION:
        stakeDeRegistrationCertificates.push(c);
        break;
      case TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION:
        stakeRegConwayCertificates.push(c);
        break;
      case TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION:
        stakeDeRegConwayCertificates.push(c);
        break;
    }
  });

  const txWithdrawals = unsignedTransaction.getWithdrawals();

  const transactionHash = unsignedTransaction.getTransactionHash().toString("hex");
  const auxiliaryData = unsignedTransaction.getAuxiliaryData();
  const extra: CardanoOperationExtra = {};

  // check for memo in auxiliary data
  if (auxiliaryData) {
    const memoMetadata = auxiliaryData.metadata.find(m => m.label === MEMO_LABEL);
    if (memoMetadata && memoMetadata.data instanceof Map) {
      const msg = memoMetadata.data.get("msg");
      if (Array.isArray(msg) && msg.length) {
        extra.memo = msg.join(", ");
      }
    }
  }

  let operationValue = accountOutput.minus(accountInput);

  if (stakeRegistrationCertificates.length) {
    const walletRegistration = stakeRegistrationCertificates.find(
      c =>
        c.cert.stakeCredential.type === HashType.ADDRESS &&
        c.cert.stakeCredential.hash.toString("hex") === stakeCredential.key,
    );
    if (walletRegistration) {
      extra.deposit = formatCurrencyUnit(
        account.currency.units[0],
        new BigNumber(protocolParams.stakeKeyDeposit),
        {
          showCode: true,
          disableRounding: true,
        },
      );
    }
  }

  if (stakeRegConwayCertificates.length) {
    const walletRegistration = stakeRegConwayCertificates.find(
      c =>
        c.cert.stakeCredential.type === HashType.ADDRESS &&
        c.cert.stakeCredential.hash.toString("hex") === stakeCredential.key,
    );
    if (walletRegistration) {
      extra.deposit = formatCurrencyUnit(
        account.currency.units[0],
        new BigNumber(walletRegistration.cert.deposit),
        {
          showCode: true,
          disableRounding: true,
        },
      );
    }
  }

  if (stakeDeRegistrationCertificates.length) {
    const walletDeRegistration = stakeDeRegistrationCertificates.find(
      c =>
        c.cert.stakeCredential.type === HashType.ADDRESS &&
        c.cert.stakeCredential.hash.toString("hex") === stakeCredential.key,
    );
    if (walletDeRegistration) {
      operationValue = operationValue.minus(protocolParams.stakeKeyDeposit);
      extra.refund = formatCurrencyUnit(
        account.currency.units[0],
        new BigNumber(protocolParams.stakeKeyDeposit),
        {
          showCode: true,
          disableRounding: true,
        },
      );
    }
  }

  if (stakeDeRegConwayCertificates.length) {
    const walletDeRegistration = stakeDeRegConwayCertificates.find(
      c =>
        c.cert.stakeCredential.type === HashType.ADDRESS &&
        c.cert.stakeCredential.hash.toString("hex") === stakeCredential.key,
    );
    if (walletDeRegistration) {
      operationValue = operationValue.minus(walletDeRegistration.cert.deposit);
      extra.refund = formatCurrencyUnit(
        account.currency.units[0],
        new BigNumber(walletDeRegistration.cert.deposit),
        {
          showCode: true,
          disableRounding: true,
        },
      );
    }
  }

  if (txWithdrawals && txWithdrawals.length) {
    const walletWithdraw = txWithdrawals.find(
      w =>
        w.rewardAccount.stakeCredential.type === HashType.ADDRESS &&
        w.rewardAccount.stakeCredential.hash.toString("hex") === stakeCredential.key,
    );
    if (walletWithdraw) {
      operationValue = operationValue.minus(walletWithdraw.amount);
      extra.rewards = formatCurrencyUnit(
        account.currency.units[0],
        new BigNumber(walletWithdraw.amount),
        {
          showCode: true,
          disableRounding: true,
        },
      );
    }
  }

  const walletVoteDelegation = txCertificates.find(
    (c): c is TyphonTypes.VoteDelegationCertificate =>
      c.type === TyphonTypes.CertificateType.VOTE_DELEGATION &&
      c.cert.stakeCredential.type === HashType.ADDRESS &&
      c.cert.stakeCredential.hash.toString("hex") === stakeCredential.key,
  );

  const opType = getOptimisticOperationType(
    txCertificates,
    !!walletVoteDelegation,
    operationValue,
    unsignedTransaction.getFee(),
    extra.rewards !== undefined,
  );

  if (opType === "DELEGATE_VOTE" && walletVoteDelegation) {
    extra.voteTarget = toVoteTarget(walletVoteDelegation.cert.dRep);
  }

  const op: CardanoOperation = {
    id: encodeOperationId(account.id, transactionHash, opType),
    hash: transactionHash,
    type: opType,
    value: operationValue.absoluteValue(),
    fee: unsignedTransaction.getFee(),
    blockHash: undefined,
    blockHeight: null,
    senders: unsignedTransaction.getInputs().map(i => i.address.getBech32()),
    recipients: unsignedTransaction.getOutputs().map(o => o.address.getBech32()),
    accountId: account.id,
    date: new Date(),
    extra,
  };

  const tokenAccount = transaction.subAccountId
    ? account.subAccounts?.find(ta => ta.id === transaction.subAccountId)
    : null;

  if (tokenAccount && opType === "OUT") {
    op.subOperations = [
      {
        id: encodeOperationId(tokenAccount.id, transactionHash, opType),
        hash: transactionHash,
        type: opType,
        value: transaction.useAllAmount ? tokenAccount.balance : transaction.amount,
        fee: transaction.fees as BigNumber,
        blockHash: undefined,
        blockHeight: null,
        senders: unsignedTransaction.getInputs().map(i => i.address.getBech32()),
        recipients: unsignedTransaction.getOutputs().map(o => o.address.getBech32()),
        accountId: tokenAccount.id,
        date: new Date(),
        extra: {},
      },
    ];
  }

  return op;
};
