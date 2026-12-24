import type { TokenAccount } from "@ledgerhq/types-live";
import {
  Transaction as TyphonTransaction,
  address as TyphonAddress,
  types as TyphonTypes,
  utils as TyphonUtils,
} from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { decodeTokenAssetId, decodeTokenCurrencyId, getTokenAssetId } from "./buildSubAccounts";
import { CARDANO_MAX_SUPPLY } from "./constants";
import {
  CardanoClaimChangeTooLow,
  CardanoInvalidProtoParams,
  CardanoMinAmountError,
  CardanoNotEnoughFunds,
  CardanoSyncRequired,
  CardanoVoteDelegationRequired,
} from "./errors";
import {
  getAccountStakeCredential,
  getBaseAddress,
  getTTL,
  mergeTokens,
  isProtocolParamsValid,
  isUtxoModelCurrent,
  toTyphonProtocolParams,
} from "./logic";
import { getClaimRewardError } from "./logic/claimReward";
import { isVoteRequiredToUndelegate } from "./logic/undelegationPreparation";
import { getVoteDelegationEffect } from "./logic/voteDelegationEffect";
import { normalizeVoteTarget, parseDRepId, type VoteTarget } from "./logic/voteTarget";
import { getNetworkParameters } from "./networks";
import {
  CardanoAccount,
  CardanoDelegation,
  CardanoOutput,
  CardanoResources,
  PaymentCredential,
  Token,
  Transaction,
} from "./types";

function sortByAdaDesc(a: CardanoOutput, b: CardanoOutput): number {
  const diff = b.amount.minus(a.amount);
  return diff.eq(0) ? 0 : diff.lt(0) ? -1 : 1;
}

const sortPureAdaFirst = (utxos: CardanoOutput[]): CardanoOutput[] => [
  ...utxos.filter(u => u.tokens.length === 0).sort(sortByAdaDesc),
  ...utxos.filter(u => u.tokens.length > 0).sort(sortByAdaDesc),
];

function getTyphonInputFromUtxo(utxo: CardanoOutput): TyphonTypes.Input {
  const address = TyphonUtils.getAddressFromHex(
    Buffer.from(utxo.address, "hex"),
  ) as TyphonTypes.ShelleyAddress;
  if (address.paymentCredential.type === TyphonTypes.HashType.ADDRESS) {
    address.paymentCredential.bipPath = utxo.paymentCredential.path;
  }

  return {
    txId: utxo.hash,
    index: utxo.index,
    amount: new BigNumber(utxo.amount),
    tokens: utxo.tokens,
    address: address,
  };
}

function getRewardWithdrawalCertificate(account: CardanoAccount): TyphonTypes.Withdrawal | null {
  if (
    !account.cardanoResources.delegation ||
    !account.cardanoResources.delegation.dRepHex ||
    account.cardanoResources.delegation.rewards.isZero()
  ) {
    return null;
  }

  return getRewardWithdrawal(account, account.cardanoResources.delegation.rewards);
}

function getRewardWithdrawal(account: CardanoAccount, amount: BigNumber): TyphonTypes.Withdrawal {
  if (!account.xpub) throw new Error("Account xpub is missing");
  const stakeCredential = getAccountStakeCredential(account.xpub, account.index);
  const stakeKeyHashCredential: TyphonTypes.HashCredential = {
    hash: Buffer.from(stakeCredential.key, "hex"),
    type: TyphonTypes.HashType.ADDRESS,
    bipPath: stakeCredential.path,
  };

  const { networkId } = getNetworkParameters(account.currency.id);
  const rewardAddress = new TyphonAddress.RewardAddress(networkId, stakeKeyHashCredential);
  return { rewardAccount: rewardAddress, amount };
}

const buildSendTokenTransaction = async ({
  account,
  transaction,
  tokenAccount,
  typhonTx,
  receiverAddress,
  changeAddress,
}: {
  account: CardanoAccount;
  transaction: Transaction;
  tokenAccount: TokenAccount;
  typhonTx: TyphonTransaction;
  receiverAddress: TyphonTypes.CardanoAddress;
  changeAddress: TyphonTypes.CardanoAddress;
}): Promise<TyphonTransaction> => {
  const cardanoResources = account.cardanoResources as CardanoResources;

  const { assetId } = decodeTokenCurrencyId(tokenAccount.token.id);
  const { policyId, assetName } = decodeTokenAssetId(assetId);
  const transactionAmount = transaction.useAllAmount ? tokenAccount.balance : transaction.amount;

  const tokensToSend = [
    {
      policyId,
      assetName,
      amount: transactionAmount,
    },
  ];
  const tokenUtxos: Array<CardanoOutput> = [];
  const otherUtxos: Array<CardanoOutput> = [];

  cardanoResources.utxos.forEach(u => {
    if (u.tokens.some(t => getTokenAssetId(t) === assetId)) {
      tokenUtxos.push(u);
    } else {
      otherUtxos.push(u);
    }
  });
  const sortedTokenUtxo = [...tokenUtxos].sort((a, b) => {
    const sendingTokenA = a.tokens.find(t => getTokenAssetId(t) === assetId) as Token;
    const sendingTokenB = b.tokens.find(t => getTokenAssetId(t) === assetId) as Token;
    const diff = sendingTokenB.amount.minus(sendingTokenA.amount);
    return diff.eq(0) ? 0 : diff.lt(0) ? -1 : 1;
  });
  const sortedOtherUtxos = [...otherUtxos].sort(sortByAdaDesc);

  let totalAddedTokenAmount = new BigNumber(0);
  const requiredMinAdaForTokens = TyphonUtils.calculateMinUtxoAmountBabbage(
    {
      address: receiverAddress,
      amount: new BigNumber(CARDANO_MAX_SUPPLY),
      tokens: tokensToSend,
    },
    new BigNumber(cardanoResources.protocolParams.utxoCostPerByte),
  );
  // Add enough utxo to cover token amount
  for (let i = 0; i < sortedTokenUtxo.length; i++) {
    const u = sortedTokenUtxo[i];
    const sendingToken = u.tokens.find(t => getTokenAssetId(t) === assetId) as Token;
    typhonTx.addInput(getTyphonInputFromUtxo(u));
    totalAddedTokenAmount = totalAddedTokenAmount.plus(sendingToken.amount);
    if (totalAddedTokenAmount.gte(transactionAmount)) break;
  }

  const requiredInputAmount = requiredMinAdaForTokens.plus(10e6);
  // Add enough utxos to cover the transaction fees
  for (let i = 0; i < sortedOtherUtxos.length; i++) {
    const u = sortedOtherUtxos[i];
    if (typhonTx.getInputAmount().ada.gte(requiredInputAmount)) {
      break;
    }
    typhonTx.addInput(getTyphonInputFromUtxo(u));
  }

  typhonTx.addOutput({
    address: receiverAddress,
    amount: requiredMinAdaForTokens,
    tokens: tokensToSend,
  });

  return typhonTx.prepareTransaction({
    inputs: [],
    changeAddress,
  });
};

const buildSendAdaTransaction = async ({
  account,
  transaction,
  typhonTx,
  receiverAddress,
  changeAddress,
}: {
  account: CardanoAccount;
  transaction: Transaction;
  typhonTx: TyphonTransaction;
  receiverAddress: TyphonTypes.CardanoAddress;
  changeAddress: TyphonTypes.CardanoAddress;
}): Promise<TyphonTransaction> => {
  const cardanoResources = account.cardanoResources as CardanoResources;
  const protocolParams = cardanoResources.protocolParams;

  if (transaction.useAllAmount) {
    // add all utxo as input
    cardanoResources.utxos.forEach(u => typhonTx.addInput(getTyphonInputFromUtxo(u)));

    const tokenBalance = mergeTokens(cardanoResources.utxos.map(u => u.tokens).flat());

    // if account holds any tokens then add it to changeAddress,
    // with minimum required ADA to spend those tokens
    if (tokenBalance.length) {
      const minAmountForChangeTokens = TyphonUtils.calculateMinUtxoAmountBabbage(
        {
          address: changeAddress,
          amount: new BigNumber(CARDANO_MAX_SUPPLY),
          tokens: tokenBalance,
        },
        new BigNumber(protocolParams.utxoCostPerByte),
      );
      typhonTx.addOutput({
        address: changeAddress,
        amount: minAmountForChangeTokens,
        tokens: tokenBalance,
      });
    }

    // Send Max: compute the fee + recipient amount explicitly instead of routing the recipient
    // through Typhon's change mechanism, whose <2 ADA dust guard would fold the whole low balance
    // into the fee (the ~10× inflated fee in LIVE-33176). Raise a clear min-UTXO error when the
    // balance can't fund a valid output rather than silently over-paying.
    const availableAda = typhonTx.getInputAmount().ada.plus(typhonTx.getAdditionalInputAda());
    const committedAda = typhonTx.getOutputAmount().ada.plus(typhonTx.getAdditionalOutputAda());
    const spendableAda = availableAda.minus(committedAda);

    const fee = typhonTx.calculateFee([
      { address: receiverAddress, amount: spendableAda, tokens: [] },
    ]);
    const recipientAmount = spendableAda.minus(fee);

    const minRecipientUtxo = typhonTx.calculateMinUtxoAmountBabbage({
      address: receiverAddress,
      amount: new BigNumber(CARDANO_MAX_SUPPLY),
      tokens: [],
    });
    if (recipientAmount.lt(minRecipientUtxo)) {
      // After fees the balance can't fund an output above the Babbage min-UTXO floor: the funds
      // are below the network's economic dust threshold and cannot be sent (they are NOT lost to
      // an inflated fee). Recoverable — the status layer maps this to a clear amount error.
      throw new CardanoMinAmountError("", {
        amount: minRecipientUtxo.div(1e6).toString(),
      });
    }

    typhonTx.setFee(fee);
    typhonTx.addOutput({
      address: receiverAddress,
      amount: recipientAmount,
      tokens: [],
    });

    return typhonTx;
  }

  // Prefer pure ADA UTXOs first to avoid unnecessarily pulling in native
  // tokens. When the required amount forces the selection of token-bearing
  // UTXOs, those tokens must be returned to self as a change output.
  const pureAdaUtxos = cardanoResources.utxos.filter(u => u.tokens.length === 0);
  const tokenBearingUtxos = cardanoResources.utxos.filter(u => u.tokens.length > 0);

  const sortedPureAdaUtxos = [...pureAdaUtxos].sort(sortByAdaDesc);
  const sortedTokenBearingUtxos = [...tokenBearingUtxos].sort(sortByAdaDesc);
  const sortedUtxos = [...sortedPureAdaUtxos, ...sortedTokenBearingUtxos];

  const selectedUtxos: Array<CardanoOutput> = [];
  const transactionInputs: Array<TyphonTypes.Input> = [];
  let usedUtxoAdaAmount = new BigNumber(0);
  // Add 10 ADA as buffer for utxo selection to cover fees and any token change output.
  const requiredInputAmount = transaction.amount.plus(10e6);
  for (let i = 0; i < sortedUtxos.length && usedUtxoAdaAmount.lte(requiredInputAmount); i++) {
    const utxo = sortedUtxos[i];
    const transactionInput = getTyphonInputFromUtxo(utxo);
    transactionInputs.push(transactionInput);
    selectedUtxos.push(utxo);
    usedUtxoAdaAmount = usedUtxoAdaAmount.plus(transactionInput.amount);
  }

  // If any selected UTXOs carry native tokens, those tokens must appear in
  // outputs or Typhon will throw "Not enough tokens". We send them back to
  // the change address, reserving the minimum required ADA for that output.
  const selectedTokenBalance = mergeTokens(selectedUtxos.flatMap(u => u.tokens));
  if (selectedTokenBalance.length > 0) {
    const minAmountForTokenChange = TyphonUtils.calculateMinUtxoAmountBabbage(
      {
        address: changeAddress,
        amount: new BigNumber(CARDANO_MAX_SUPPLY),
        tokens: selectedTokenBalance,
      },
      new BigNumber(protocolParams.utxoCostPerByte),
    );
    typhonTx.addOutput({
      address: changeAddress,
      amount: minAmountForTokenChange,
      tokens: selectedTokenBalance,
    });
  }

  typhonTx.addOutput({
    address: receiverAddress,
    amount: transaction.amount,
    tokens: [],
  });

  return typhonTx.prepareTransaction({
    inputs: transactionInputs,
    changeAddress,
  });
};

function getStakeKeyHashCredential(account: CardanoAccount): TyphonTypes.HashCredential {
  const stakeCredential = getAccountStakeCredential(account.xpub as string, account.index);
  return {
    hash: Buffer.from(stakeCredential.key, "hex"),
    type: TyphonTypes.HashType.ADDRESS,
    bipPath: stakeCredential.path,
  };
}

/**
 * Selects pure-ADA UTXOs first, then token-bearing ones, each largest first, until they exceed
 * `amount` plus a 10 ADA buffer for fees and deposits plus the minimum ADA that the change output
 * must hold for the selected tokens.
 */
function selectStakingInputs(
  utxos: CardanoOutput[],
  amount: BigNumber,
  changeAddress: TyphonTypes.CardanoAddress,
  utxoCostPerByte: string,
): TyphonTypes.Input[] {
  const sortedUtxos = sortPureAdaFirst(utxos);
  const selectedUtxos: CardanoOutput[] = [];
  const transactionInputs: TyphonTypes.Input[] = [];
  let usedUtxoAdaAmount = new BigNumber(0);
  let requiredInputAmount = amount.plus(10e6);
  for (let i = 0; i < sortedUtxos.length && usedUtxoAdaAmount.lte(requiredInputAmount); i++) {
    const utxo = sortedUtxos[i];
    const transactionInput = getTyphonInputFromUtxo(utxo);
    transactionInputs.push(transactionInput);
    selectedUtxos.push(utxo);
    usedUtxoAdaAmount = usedUtxoAdaAmount.plus(transactionInput.amount);

    const selectedTokens = mergeTokens(selectedUtxos.flatMap(u => u.tokens));
    if (selectedTokens.length > 0) {
      const minAdaForTokenChange = TyphonUtils.calculateMinUtxoAmountBabbage(
        {
          address: changeAddress,
          amount: new BigNumber(CARDANO_MAX_SUPPLY),
          tokens: selectedTokens,
        },
        new BigNumber(utxoCostPerByte),
      );
      requiredInputAmount = amount.plus(10e6).plus(minAdaForTokenChange);
    }
  }
  return transactionInputs;
}

const buildDelegateTransaction = async ({
  account,
  transaction,
  typhonTx,
  changeAddress,
}: {
  account: CardanoAccount;
  transaction: Transaction;
  typhonTx: TyphonTransaction;
  changeAddress: TyphonTypes.CardanoAddress;
}): Promise<TyphonTransaction> => {
  const protocolParams = transaction.protocolParams;
  if (!protocolParams) throw new Error("Missing protocol parameters"); // protocolParams will always be present

  const cardanoResources = account.cardanoResources as CardanoResources;
  const stakeKeyHashCredential = getStakeKeyHashCredential(account);

  if (!cardanoResources.delegation || !cardanoResources.delegation.status) {
    const stakeRegistrationCert: TyphonTypes.StakeKeyRegistrationCertificate = {
      type: TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
      cert: {
        stakeCredential: stakeKeyHashCredential,
        deposit: new BigNumber(protocolParams.stakeKeyDeposit),
      },
    };
    typhonTx.addCertificate(stakeRegistrationCert);
  }

  const delegationCert: TyphonTypes.StakeDelegationCertificate = {
    type: TyphonTypes.CertificateType.STAKE_DELEGATION,
    cert: {
      stakeCredential: stakeKeyHashCredential,
      poolHash: transaction.poolId as string,
    },
  };
  typhonTx.addCertificate(delegationCert);

  const transactionInputs = selectStakingInputs(
    cardanoResources.utxos,
    transaction.amount,
    changeAddress,
    protocolParams.utxoCostPerByte,
  );

  const canWithdrawRewards = getVoteDelegationEffect(account) === "effective";
  const rewardsWithdrawalCertificate = canWithdrawRewards
    ? getRewardWithdrawalCertificate(account)
    : null;
  if (rewardsWithdrawalCertificate) typhonTx.addWithdrawal(rewardsWithdrawalCertificate);

  return typhonTx.prepareTransaction({
    inputs: transactionInputs,
    changeAddress,
  });
};

const buildUndelegateTransaction = async ({
  account,
  transaction,
  typhonTx,
  changeAddress,
}: {
  account: CardanoAccount;
  transaction: Transaction;
  typhonTx: TyphonTransaction;
  changeAddress: TyphonTypes.CardanoAddress;
}): Promise<TyphonTransaction> => {
  const protocolParams = transaction.protocolParams;
  if (!protocolParams) throw new Error("Missing protocol parameters");

  const cardanoResources = account.cardanoResources as CardanoResources;
  const stakeKeyHashCredential = getStakeKeyHashCredential(account);

  if (!cardanoResources.delegation || !cardanoResources.delegation.status) {
    throw new Error("StakeKey is not registered");
  }

  if (isVoteRequiredToUndelegate(account)) throw new CardanoVoteDelegationRequired();

  // The refund and the rewards can fund the transaction, but the network requires an input.
  if (cardanoResources.utxos.length === 0) throw new CardanoNotEnoughFunds();

  const rewardsWithdrawalCertificate = getRewardWithdrawalCertificate(account);
  if (rewardsWithdrawalCertificate) typhonTx.addWithdrawal(rewardsWithdrawalCertificate);

  const stakeKeyDeRegistrationCertificate: TyphonTypes.StakeKeyDeRegistrationCertificate = {
    type: TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
    cert: {
      stakeCredential: stakeKeyHashCredential,
      deposit: new BigNumber(cardanoResources.delegation.deposit),
    },
  };
  typhonTx.addCertificate(stakeKeyDeRegistrationCertificate);

  const transactionInputs = selectStakingInputs(
    cardanoResources.utxos,
    transaction.amount,
    changeAddress,
    protocolParams.utxoCostPerByte,
  );

  return typhonTx.prepareTransaction({
    inputs: transactionInputs,
    changeAddress,
  });
};

function getTyphonDRep(target: VoteTarget): TyphonTypes.DRep {
  switch (target.type) {
    case "abstain":
      return { type: TyphonTypes.DRepType.ABSTAIN, key: undefined };
    case "noConfidence":
      return { type: TyphonTypes.DRepType.NO_CONFIDENCE, key: undefined };
    case "drep": {
      const { type, hash } = parseDRepId(target.dRepId);
      return {
        type: type === "keyHash" ? TyphonTypes.DRepType.ADDRESS : TyphonTypes.DRepType.SCRIPT,
        key: Buffer.from(hash, "hex"),
      };
    }
  }
}

const sumAda = (outputs: Pick<TyphonTypes.Output, "amount">[]): BigNumber =>
  outputs.reduce((total, { amount }) => total.plus(amount), new BigNumber(0));

const buildVoteDelegateTransaction = ({
  account,
  transaction,
  typhonTx,
  changeAddress,
}: {
  account: CardanoAccount;
  transaction: Transaction;
  typhonTx: TyphonTransaction;
  changeAddress: TyphonTypes.CardanoAddress;
}): TyphonTransaction => {
  const protocolParams = transaction.protocolParams;
  if (!protocolParams) throw new Error("Missing protocol parameters");
  const dRep = getTyphonDRep(normalizeVoteTarget(transaction.voteTarget));

  const cardanoResources = account.cardanoResources as CardanoResources;
  const stakeKeyHashCredential = getStakeKeyHashCredential(account);

  // The chain applies certificates in order: the registration must precede the vote delegation.
  if (!cardanoResources.delegation?.status) {
    const stakeRegistrationCert: TyphonTypes.StakeKeyRegistrationCertificate = {
      type: TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
      cert: {
        stakeCredential: stakeKeyHashCredential,
        deposit: new BigNumber(protocolParams.stakeKeyDeposit),
      },
    };
    typhonTx.addCertificate(stakeRegistrationCert);
  }

  const voteCertificate: TyphonTypes.VoteDelegationCertificate = {
    type: TyphonTypes.CertificateType.VOTE_DELEGATION,
    cert: { stakeCredential: stakeKeyHashCredential, dRep },
  };
  typhonTx.addCertificate(voteCertificate);

  const transactionInputs = selectStakingInputs(
    cardanoResources.utxos,
    new BigNumber(0),
    changeAddress,
    protocolParams.utxoCostPerByte,
  );

  const preparedTx = typhonTx.prepareTransaction({
    inputs: transactionInputs,
    changeAddress,
  });

  // Typhon adds a change too small for an output to the fee. Without a UTXO left, the account could
  // not recover its deposit.
  const spentAda = preparedTx.getFee().plus(preparedTx.getAdditionalOutputAda());
  if (spentAda.gte(sumAda(cardanoResources.utxos))) throw new CardanoNotEnoughFunds();
  return preparedTx;
};

const getAvailableAda = (typhonTx: TyphonTransaction): BigNumber =>
  typhonTx.getInputAmount().ada.plus(typhonTx.getAdditionalInputAda());

/** The outputs that return the tokens of the inputs, or one without tokens, at their minimum ADA. */
function getMinimumChange(
  typhonTx: TyphonTransaction,
  changeAddress: TyphonTypes.CardanoAddress,
): TyphonTypes.Output[] {
  const { tokens: inputTokens } = typhonTx.getInputAmount();
  const tokenSets = inputTokens.length
    ? TyphonUtils.getMaximumTokenSets(inputTokens, typhonTx.protocolParams.maxValueSize)
    : [[]];

  return tokenSets.map(tokens => {
    const getMinimumAda = (amount: BigNumber) =>
      typhonTx.calculateMinUtxoAmountBabbage({ address: changeAddress, amount, tokens });
    // The minimum grows with the encoded size of the amount, so the first result can be too high.
    const amount = getMinimumAda(getMinimumAda(new BigNumber(CARDANO_MAX_SUPPLY)));
    return { address: changeAddress, amount, tokens };
  });
}

/** The change that spends all the available ADA, or undefined if it cannot fund its outputs. */
function getFullChange(
  typhonTx: TyphonTransaction,
  changeAddress: TyphonTypes.CardanoAddress,
): { fee: BigNumber; outputs: TyphonTypes.Output[] } | undefined {
  const minimumChange = getMinimumChange(typhonTx, changeAddress);
  const otherOutputs = minimumChange.slice(0, -1);
  const lastOutput = minimumChange.at(-1);
  if (!lastOutput) return undefined;

  const amountBeforeFee = getAvailableAda(typhonTx).minus(sumAda(otherOutputs));
  if (amountBeforeFee.lte(0)) return undefined;
  const fee = typhonTx.calculateFee([...otherOutputs, { ...lastOutput, amount: amountBeforeFee }]);

  const change = { ...lastOutput, amount: amountBeforeFee.minus(fee) };
  const isFunded =
    change.amount.gt(0) && change.amount.gte(typhonTx.calculateMinUtxoAmountBabbage(change));
  return isFunded ? { fee, outputs: [...otherOutputs, change] } : undefined;
}

/**
 * Builds its own change: Typhon's `prepareTransaction` adds a change below about 2 ADA to the fee
 * when it cannot fund an output, even where an exact calculation can.
 */
const buildClaimRewardTransaction = ({
  account,
  typhonTx,
  changeAddress,
}: {
  account: CardanoAccount;
  typhonTx: TyphonTransaction;
  changeAddress: TyphonTypes.CardanoAddress;
}): TyphonTransaction => {
  const claimError = getClaimRewardError(account);
  if (claimError) throw claimError;

  const { utxos } = account.cardanoResources;
  if (utxos.length === 0) throw new CardanoNotEnoughFunds();

  const { rewards } = account.cardanoResources.delegation as CardanoDelegation;
  typhonTx.addWithdrawal(getRewardWithdrawal(account, rewards));

  for (const utxo of sortPureAdaFirst(utxos)) {
    typhonTx.addInput(getTyphonInputFromUtxo(utxo));
    const change = getFullChange(typhonTx, changeAddress);
    if (!change) continue;

    typhonTx.setFee(change.fee);
    change.outputs.forEach(output => typhonTx.addOutput(output));
    const { maxTxSize } = typhonTx.protocolParams;
    if (maxTxSize && typhonTx.calculateTxSize() > maxTxSize) {
      throw new Error("Tx size limit reached");
    }
    return typhonTx;
  }

  const minimumChange = getMinimumChange(typhonTx, changeAddress);
  if (getAvailableAda(typhonTx).lt(typhonTx.calculateFee(minimumChange))) {
    throw new CardanoNotEnoughFunds();
  }
  throw new CardanoClaimChangeTooLow("", { amount: sumAda(minimumChange).div(1e6).toString() });
};

/**
 *
 * @param {CardanoAccount} account
 * @param {Transaction} transaction
 *
 * @returns {TyphonTransaction}
 */
export const buildTransaction = async (
  account: CardanoAccount,
  transaction: Transaction,
): Promise<TyphonTransaction> => {
  const cardanoResources = account.cardanoResources as CardanoResources;
  const { protocolParams } = transaction;

  if (!isUtxoModelCurrent(cardanoResources)) {
    throw new CardanoSyncRequired();
  }

  if (!protocolParams || !isProtocolParamsValid(protocolParams)) {
    throw new CardanoInvalidProtoParams();
  }

  const typhonTx = new TyphonTransaction({
    protocolParams: toTyphonProtocolParams(protocolParams),
  });
  const ttl = getTTL(account.currency.id);
  typhonTx.setTTL(ttl);

  // Conway governance opt-in for the pool delegation only: when an account has unclaimed rewards but
  // no dRep, a delegate registers an ABSTAIN vote-delegation certificate so future reward
  // withdrawals stay valid. An undelegate must withdraw in the same transaction, which only an
  // earlier vote allows. A plain send must NOT carry this — the Conway
  // ConwayWdrlNotDelegatedToDRep rule constrains only a tx that withdraws, so a send with no
  // withdrawal is valid with zero certificates, and injecting one breaks swaps (the device swap
  // policy denies num_certificates != 0). Gated as an explicit staking-mode allowlist (not
  // `!== "send"`) so a future mode can't silently inherit the injection.
  if (
    transaction.mode === "delegate" &&
    account.cardanoResources.delegation?.rewards.gt(0) &&
    !account.cardanoResources.delegation.dRepHex
  ) {
    const stakeCred = getAccountStakeCredential(account.xpub as string, account.index);
    const stakeCredential: TyphonTypes.HashCredential = {
      hash: Buffer.from(stakeCred.key, "hex"),
      type: TyphonTypes.HashType.ADDRESS,
      bipPath: stakeCred.path,
    };
    const abstainDRep: TyphonTypes.DRep = {
      type: TyphonTypes.DRepType.ABSTAIN,
      key: undefined,
    };

    const voteCertificate: TyphonTypes.VoteDelegationCertificate = {
      type: TyphonTypes.CertificateType.VOTE_DELEGATION,
      cert: { stakeCredential, dRep: abstainDRep },
    };
    typhonTx.addCertificate(voteCertificate);
  }

  const metadata: Array<TyphonTypes.Metadata> = [];
  if (transaction.memo) {
    metadata.push({
      label: 674,
      data: new Map([["msg", [transaction.memo]]]),
    });
  }
  if (metadata.length) {
    typhonTx.setAuxiliaryData({ metadata });
  }

  const networkParams = getNetworkParameters(account.currency.id);
  const unusedInternalCred = cardanoResources.internalCredentials.find(
    cred => !cred.isUsed,
  ) as PaymentCredential;

  const changeAddress = getBaseAddress({
    networkId: networkParams.networkId,
    paymentCred: unusedInternalCred,
    stakeCred: getAccountStakeCredential(account.xpub as string, account.index),
  });

  if (transaction.mode === "send") {
    const receiverAddress = TyphonUtils.getAddressFromString(transaction.recipient);
    if (transaction.subAccountId) {
      // Token Transaction
      const tokenAccount = account.subAccounts
        ? account.subAccounts.find(a => {
            return a.id === transaction.subAccountId;
          })
        : undefined;

      if (!tokenAccount || tokenAccount.type !== "TokenAccount") {
        throw new Error("TokenAccount not found");
      }

      return buildSendTokenTransaction({
        account,
        transaction,
        tokenAccount,
        typhonTx,
        receiverAddress,
        changeAddress,
      });
    }
    // Normal ADA Transaction
    return buildSendAdaTransaction({
      account,
      transaction,
      typhonTx,
      receiverAddress,
      changeAddress,
    });
  } else if (transaction.mode === "delegate") {
    return buildDelegateTransaction({ account, transaction, typhonTx, changeAddress });
  } else if (transaction.mode === "undelegate") {
    return buildUndelegateTransaction({ account, transaction, typhonTx, changeAddress });
  } else if (transaction.mode === "voteDelegate") {
    return buildVoteDelegateTransaction({ account, transaction, typhonTx, changeAddress });
  } else if (transaction.mode === "claimReward") {
    return buildClaimRewardTransaction({ account, typhonTx, changeAddress });
  } else {
    throw new Error("Invalid transaction mode");
  }
};
