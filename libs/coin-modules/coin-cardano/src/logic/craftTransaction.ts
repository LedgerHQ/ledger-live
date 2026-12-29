import type {
  AssetInfo,
  CraftedTransaction,
  FeeEstimation,
  StakingTransactionIntent,
  StringMemo,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import type { CardanoCoinConfig } from "../config";
import {
  Transaction as TyphonTransaction,
  address as TyphonAddress,
  types as TyphonTypes,
  utils as TyphonUtils,
} from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { getAllTransactionsByKeys } from "../api/fetchTransactions";
import { getDelegationInfo } from "../api/getDelegationInfo";
import { fetchNetworkInfo } from "../api/getNetworkInfo";
import { CARDANO_MAX_SUPPLY, MEMO_LABEL } from "../constants";
import type { APITransaction } from "../api/api-types";
import { CardanoMinAmountError, CardanoVoteDelegationRequired } from "../errors";
import {
  type DerivedUtxo,
  deriveUtxos,
  findVoteDelegation,
  getTTL,
  isFailedTransaction,
  isTestnet,
  isTokenAsset,
  mergeTokens,
  toTyphonProtocolParams,
} from "../logic";
import { getNetworkParameters } from "../networks";
import { CardanoDelegation, ProtocolParams } from "../types";
import {
  EMPTY_CREDENTIAL_KEY,
  extractPaymentKeyFromAddress,
  extractStakeKeyFromAddress,
} from "../utils";
import { withDRepStatus } from "./dReps";
import {
  type CastVote,
  resolveVoteDelegationEffect,
  type VoteDelegationEffect,
} from "./voteDelegationEffect";
import { isSameVoteTarget } from "./voteTarget";

/**
 * The CoinModule API receives only the sender address (no xpub), so all inputs share the
 * sender's payment credential. Using the sender address as each input's address yields the
 * correct payment credential for Typhon's required-witness tracking; the BIP path (signing
 * metadata) is intentionally absent and supplied later by the device-signing step.
 */
function toTyphonInput(
  utxo: DerivedUtxo,
  senderAddress: TyphonTypes.ShelleyAddress,
): TyphonTypes.Input {
  return {
    txId: utxo.txId,
    index: utxo.index,
    amount: utxo.amount,
    tokens: utxo.tokens,
    address: senderAddress,
  };
}

/**
 * Parse a token asset reference into its parts. Matches the canonical Cardano asset id
 * (getTokenAssetId in buildSubAccounts, also emitted by getBalance): the 28-byte (56 hex char)
 * policy id concatenated with the asset name, no separator. The asset name is 0–32 bytes of hex
 * (empty is valid). Rejects malformed references up front rather than letting Typhon fail
 * opaquely or craft the wrong asset.
 */
function parseTokenAssetReference(asset: AssetInfo): { policyId: string; assetName: string } {
  const reference = (asset as { assetReference?: string }).assetReference ?? "";
  const policyId = reference.slice(0, 56);
  const assetName = reference.slice(56);
  if (
    !/^[0-9a-fA-F]{56}$/.test(policyId) ||
    !/^[0-9a-fA-F]*$/.test(assetName) ||
    assetName.length % 2 !== 0 ||
    assetName.length > 64
  ) {
    throw new Error("Invalid token asset reference");
  }
  return { policyId, assetName };
}

function stakeHashCredential(stakeKey: string): TyphonTypes.HashCredential {
  return {
    hash: Buffer.from(stakeKey, "hex"),
    type: TyphonTypes.HashType.ADDRESS,
  };
}

/**
 * The newest vote for the current DRep cast since it registered. Only the sender's payment key is
 * visible, so a newer vote can be missing: an older one must not prove the delegation ineffective.
 */
function findVoteForCurrentDRep(
  transactions: APITransaction[],
  stakeKey: string,
  networkId: number,
  delegation: CardanoDelegation,
): CastVote | undefined {
  const registeredAt = Date.parse(delegation.dRepRegisteredAt ?? "");
  return transactions.reduce<CastVote | undefined>((latest, tx) => {
    if (isFailedTransaction(tx)) return latest;
    const target = findVoteDelegation(tx, stakeKey, networkId)?.voteTarget;
    if (!target || !isSameVoteTarget(target, delegation.dRepHex)) return latest;
    const date = new Date(tx.timestamp);
    const isSinceRegistration = date.getTime() >= registeredAt;
    return isSinceRegistration && (!latest || date > latest.date) ? { date, target } : latest;
  }, undefined);
}

/**
 * Withdraws the rewards on the staking flows (delegate/undelegate). Conway rejects a withdrawal
 * without a vote delegation in force (ConwayWdrlNotDelegatedToDRep), so a delegation keeps the
 * rewards unless the vote is "effective". A stake key with rewards left cannot be de-registered, so
 * an undelegation withdraws them on "unknown" too, and the network may reject it. Not run for a send
 * or token transfer: the device swap policy denies any certificate or withdrawal.
 */
function addRewardWithdrawal(
  typhonTx: TyphonTransaction,
  config: CardanoCoinConfig,
  stakeKey: string,
  rewards: BigNumber,
  mode: string,
  voteEffect: VoteDelegationEffect,
): void {
  const isUndelegation = mode === "undelegate";
  if (isUndelegation && voteEffect === "notEffective") throw new CardanoVoteDelegationRequired();
  if (!isUndelegation && voteEffect !== "effective") return;

  const networkId = isTestnet(config)
    ? TyphonTypes.NetworkId.TESTNET
    : TyphonTypes.NetworkId.MAINNET;
  typhonTx.addWithdrawal({
    rewardAccount: new TyphonAddress.RewardAddress(networkId, stakeHashCredential(stakeKey)),
    amount: rewards,
  });
}

function addStakingCertificates(
  typhonTx: TyphonTransaction,
  intent: StakingTransactionIntent<StringMemo>,
  protocolParams: ProtocolParams,
  stakeKey: string,
  delegation: CardanoDelegation | undefined,
): void {
  const stakeCredential = stakeHashCredential(stakeKey);

  if (intent.mode === "delegate") {
    if (!intent.valAddress) throw new Error("Missing pool id for delegation");

    if (!delegation?.status) {
      typhonTx.addCertificate({
        type: TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
        cert: {
          stakeCredential,
          deposit: new BigNumber(protocolParams.stakeKeyDeposit),
        },
      });
    }

    typhonTx.addCertificate({
      type: TyphonTypes.CertificateType.STAKE_DELEGATION,
      cert: { stakeCredential, poolHash: intent.valAddress },
    });
    return;
  }

  if (intent.mode === "undelegate") {
    if (!delegation?.status) {
      throw new Error("Stake key is not registered");
    }
    typhonTx.addCertificate({
      type: TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
      cert: {
        stakeCredential,
        deposit: new BigNumber(delegation.deposit || 0),
      },
    });
    return;
  }

  throw new Error(`Unsupported staking mode: ${intent.mode}`);
}

/**
 * Add the output(s) for a native ADA send and return the change address. A send-all keeps any
 * tokens the sender holds on the sender (a max-ADA send must not transfer them) and returns the
 * recipient as the change address — the explicit recipient ADA output is added by the caller's
 * send-all branch. A fixed-amount send adds an explicit recipient output and change returns to the
 * sender. Mirrors the legacy buildSendAdaTransaction behaviour.
 */
function addNativeOutputs(
  typhonTx: TyphonTransaction,
  intent: TransactionIntent<StringMemo>,
  senderAddress: TyphonTypes.ShelleyAddress,
  inputs: TyphonTypes.Input[],
  protocolParams: ProtocolParams,
): TyphonTypes.CardanoAddress {
  if (intent.useAllAmount) {
    const heldTokens = mergeTokens(inputs.flatMap(i => i.tokens));
    if (heldTokens.length) {
      typhonTx.addOutput({
        address: senderAddress,
        amount: TyphonUtils.calculateMinUtxoAmountBabbage(
          { address: senderAddress, amount: new BigNumber(CARDANO_MAX_SUPPLY), tokens: heldTokens },
          new BigNumber(protocolParams.utxoCostPerByte),
        ),
        tokens: heldTokens,
      });
    }
    return TyphonUtils.getAddressFromString(intent.recipient);
  }

  if (intent.amount <= 0n) throw new Error("Transaction amount must be positive");
  const recipientAddress = TyphonUtils.getAddressFromString(intent.recipient);
  const amount = new BigNumber(intent.amount.toString());
  // Every Cardano output must hold at least the Babbage min-UTXO for its size; an amount below
  // that floor crafts a body the node rejects. Fail early with a clear error instead.
  const minAda = TyphonUtils.calculateMinUtxoAmountBabbage(
    { address: recipientAddress, amount: new BigNumber(CARDANO_MAX_SUPPLY), tokens: [] },
    new BigNumber(protocolParams.utxoCostPerByte),
  );
  if (amount.lt(minAda)) {
    throw new CardanoMinAmountError("", { amount: minAda.div(1e6).toString() });
  }
  typhonTx.addOutput({ address: recipientAddress, amount, tokens: [] });
  return senderAddress;
}

/**
 * Add the multiasset output for a token transfer: the recipient receives the requested token
 * plus the minimum ADA required to carry it. On `useAllAmount` the full held balance of that
 * token (summed across the sender's UTXOs) is sent — Typhon then pulls every token-bearing UTXO
 * to cover the output and returns the leftover ADA (and any other tokens) to the sender as change.
 */
function addTokenOutput(
  typhonTx: TyphonTransaction,
  intent: TransactionIntent<StringMemo>,
  inputs: TyphonTypes.Input[],
  protocolParams: ProtocolParams,
): void {
  const { policyId, assetName } = parseTokenAssetReference(intent.asset);
  const heldAmount =
    mergeTokens(inputs.flatMap(i => i.tokens)).find(
      t => t.policyId === policyId && t.assetName === assetName,
    )?.amount ?? new BigNumber(0);
  const amount = intent.useAllAmount ? heldAmount : new BigNumber(intent.amount.toString());
  if (amount.lte(0)) {
    throw new Error(
      intent.useAllAmount
        ? "Sender holds none of the requested token"
        : "Transaction amount must be positive",
    );
  }
  const receiverAddress = TyphonUtils.getAddressFromString(intent.recipient);
  const tokens: TyphonTypes.Token[] = [{ policyId, assetName, amount }];
  const requiredMinAda = TyphonUtils.calculateMinUtxoAmountBabbage(
    { address: receiverAddress, amount: new BigNumber(CARDANO_MAX_SUPPLY), tokens },
    new BigNumber(protocolParams.utxoCostPerByte),
  );
  typhonTx.addOutput({ address: receiverAddress, amount: requiredMinAda, tokens });
}

/**
 * Reconcile a user-supplied fee against the fee Typhon estimated while balancing the
 * transaction. The fee difference is absorbed by the change output (the last output, which
 * Typhon appends as change), keeping inputs = outputs + fee. Throws when the custom fee is
 * below the protocol minimum, when there is no change output to absorb the difference, or
 * when doing so would push that output below the min-UTXO floor.
 */
function applyCustomFee(
  typhonTx: TyphonTransaction,
  baseOutputCount: number,
  customFee: BigNumber,
): void {
  // Typhon's estimate is the protocol minimum fee for this tx size; a lower custom fee would
  // balance arithmetically but be rejected on-chain, so refuse it rather than craft a dud.
  const estimatedFee = typhonTx.getFee();
  if (customFee.eq(estimatedFee)) return;
  if (customFee.lt(estimatedFee)) {
    throw new Error("Custom fee is below the minimum required fee");
  }

  const outputs = typhonTx.getOutputs();
  if (outputs.length <= baseOutputCount) {
    throw new Error("Cannot apply custom fee: transaction has no change output");
  }

  const changeOutput = outputs[outputs.length - 1];
  const delta = customFee.minus(estimatedFee);
  const newAmount = changeOutput.amount.minus(delta);
  const minUtxo = typhonTx.calculateMinUtxoAmountBabbage(changeOutput);
  if (newAmount.lt(minUtxo)) {
    throw new Error("Custom fee too high: change output would fall below the min-UTXO amount");
  }

  changeOutput.amount = newAmount;
  typhonTx.setFee(customFee);
}

async function getSenderDelegation(
  config: CardanoCoinConfig,
  stakeKey: string | undefined,
  intent: TransactionIntent<StringMemo>,
): Promise<CardanoDelegation | undefined> {
  if (!stakeKey) return undefined;
  const delegation = await getDelegationInfo(config, stakeKey);
  const needsDRepStatus = intent.intentType === "staking" && !!delegation?.rewards.gt(0);
  return needsDRepStatus ? withDRepStatus(config, delegation) : delegation;
}

/**
 * Build the unsigned Typhon transaction for a CoinModule intent (native ADA, token, or
 * staking delegate/undelegate). Inputs are the sender address's UTXOs and change returns to
 * the sender. Per-input BIP paths required by the device are signing metadata added
 * downstream, not part of this body — so no xpub/account sync is needed here.
 */
export async function buildUnsignedTransaction(
  config: CardanoCoinConfig,
  currencyId: string,
  intent: TransactionIntent<StringMemo>,
  customFees?: FeeEstimation,
): Promise<TyphonTransaction> {
  const paymentKey = extractPaymentKeyFromAddress(intent.sender);
  if (paymentKey === EMPTY_CREDENTIAL_KEY) {
    throw new Error("Unsupported sender address");
  }
  // Carried by the sender address; needed for the delegation fetch and Conway obligations below.
  const stakeKey = extractStakeKeyFromAddress(intent.sender);

  // Protocol params, the sender's tx history (for UTXOs) and the delegation state are independent
  // network calls — fetch them in parallel rather than serially.
  const [{ protocolParams }, { transactions }, delegation] = await Promise.all([
    fetchNetworkInfo(config),
    getAllTransactionsByKeys(config, [paymentKey], 0),
    getSenderDelegation(config, stakeKey, intent),
  ]);

  const typhonTx = new TyphonTransaction({
    protocolParams: toTyphonProtocolParams(protocolParams),
  });
  typhonTx.setTTL(getTTL(currencyId));

  const memo = "memo" in intent && intent.memo?.type === "string" ? intent.memo.value : undefined;
  if (memo) {
    typhonTx.setAuxiliaryData({
      metadata: [{ label: MEMO_LABEL, data: new Map([["msg", [memo]]]) }],
    });
  }

  const senderAddress = TyphonUtils.getAddressFromString(
    intent.sender,
  ) as TyphonTypes.ShelleyAddress;
  // Derived from confirmed history only — with just an address (no pending-operation state) two
  // craft calls before the first broadcast confirms may select the same UTXO. Same single-address
  // constraint as getBalance/listOperations.
  const inputs = deriveUtxos(transactions, paymentKey).map(u => toTyphonInput(u, senderAddress));
  if (!inputs.length) {
    throw new Error("No spendable UTXOs for sender address");
  }

  // changeAddress is the sender for fixed-amount sends/staking; for a send-all it is the recipient
  // (the send-all branch below sends the balance minus fee there as an explicit output).
  let changeAddress: TyphonTypes.CardanoAddress = senderAddress;

  const isTokenTransfer = isTokenAsset(intent.asset);

  if (intent.intentType === "staking") {
    if (!stakeKey) throw new Error("Sender address has no stake credential");
    addStakingCertificates(
      typhonTx,
      intent as StakingTransactionIntent<StringMemo>,
      protocolParams,
      stakeKey,
      delegation,
    );
    // After the certificates, so that an unregistered stake key is reported first.
    if (delegation?.rewards.gt(0)) {
      const { networkId } = getNetworkParameters(currencyId);
      const voteEffect = resolveVoteDelegationEffect(
        delegation,
        () => findVoteForCurrentDRep(transactions, stakeKey, networkId, delegation),
        currencyId,
      );
      addRewardWithdrawal(
        typhonTx,
        config,
        stakeKey,
        delegation.rewards,
        (intent as StakingTransactionIntent<StringMemo>).mode,
        voteEffect,
      );
    }
  } else if (isTokenTransfer) {
    addTokenOutput(typhonTx, intent, inputs, protocolParams);
  } else {
    changeAddress = addNativeOutputs(typhonTx, intent, senderAddress, inputs, protocolParams);
  }

  // Spend the largest UTXOs first so Typhon's coin selection covers the outputs with the fewest
  // inputs (smaller tx, lower fee) — mirrors the legacy builder's largest-first ordering.
  inputs.sort((a, b) => b.amount.comparedTo(a.amount));

  const sweepAll = intent.intentType === "transaction" && !isTokenTransfer && !!intent.useAllAmount;
  const baseOutputCount = typhonTx.getOutputs().length;

  let prepared: TyphonTransaction;
  if (sweepAll) {
    // Send-all: spend every UTXO and compute the fee + recipient amount explicitly instead of
    // using Typhon's change mechanism, whose <2 ADA dust guard would fold the whole low balance
    // into the fee (LIVE-33176). Mirrors the bridge fix in buildSendAdaTransaction.
    inputs.forEach(input => typhonTx.addInput(input));

    const availableAda = typhonTx.getInputAmount().ada.plus(typhonTx.getAdditionalInputAda());
    const committedAda = typhonTx.getOutputAmount().ada.plus(typhonTx.getAdditionalOutputAda());
    const spendableAda = availableAda.minus(committedAda);

    const fee = typhonTx.calculateFee([
      { address: changeAddress, amount: spendableAda, tokens: [] },
    ]);
    const recipientAmount = spendableAda.minus(fee);

    const minRecipientUtxo = typhonTx.calculateMinUtxoAmountBabbage({
      address: changeAddress,
      amount: new BigNumber(CARDANO_MAX_SUPPLY),
      tokens: [],
    });
    if (recipientAmount.lt(minRecipientUtxo)) {
      // After fees the balance can't fund an output above the Babbage min-UTXO floor — the funds
      // are below the network's economic dust threshold and cannot be sent (not lost to fee).
      throw new CardanoMinAmountError("", { amount: minRecipientUtxo.div(1e6).toString() });
    }

    typhonTx.setFee(fee);
    typhonTx.addOutput({ address: changeAddress, amount: recipientAmount, tokens: [] });
    prepared = typhonTx;
  } else {
    // Typhon selects the minimal input set from the available inputs and returns change to the
    // sender (or, for a token send-all, sweeps token-bearing UTXOs — see addTokenOutput).
    prepared = typhonTx.prepareTransaction({ inputs, changeAddress });
  }

  if (customFees) {
    applyCustomFee(prepared, baseOutputCount, new BigNumber(customFees.value.toString()));
  }

  return prepared;
}

/**
 * Craft an unsigned Cardano transaction from a CoinModule intent. Returns the unsigned CBOR
 * payload (ready for the downstream device-signing step) and the resolved fee.
 */
export async function craftTransaction(
  config: CardanoCoinConfig,
  currencyId: string,
  intent: TransactionIntent<StringMemo>,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const tx = await buildUnsignedTransaction(config, currencyId, intent, customFees);
  const { payload } = tx.buildTransaction();
  return {
    transaction: payload,
    details: { fees: tx.getFee().toFixed(0) },
  };
}
