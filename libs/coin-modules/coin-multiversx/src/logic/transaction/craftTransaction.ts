import invariant from "invariant";
import type {
  CraftedTransaction,
  FeeEstimation,
  StakingTransactionIntent,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import {
  GAS_PRICE,
  TRANSACTION_OPTIONS_TX_HASH_SIGN,
  TRANSACTION_VERSION_DEFAULT,
  MULTIVERSX_STAKING_POOL,
} from "../../constants";
import type { MultiversXProtocolTransaction } from "../../types";
import type { MultiversXNetworkApi } from "../../network/api";
import { isValidAddress } from "../validateAddress";
import { getGasAndData } from "../utils";
import { estimateFees } from "./estimateFees";

function getSequence({ sequence }: TransactionIntent | StakingTransactionIntent) {
  if (typeof sequence !== "bigint" || sequence < 0n) return undefined;
  invariant(sequence <= BigInt(Number.MAX_SAFE_INTEGER), `Invalid sequence: ${sequence}`);
  return Number(sequence);
}

/**
 * Craft a MultiversX unsigned transaction from a TransactionIntent or StakingTransactionIntent.
 *
 * Returns a JSON-serialized MultiversXProtocolTransaction (version 2, options 0b0001).
 */
export async function craftTransaction(
  api: MultiversXNetworkApi,
  intent: TransactionIntent | StakingTransactionIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  if (!isValidAddress(intent.sender)) {
    throw new Error(`Invalid sender address: ${intent.sender}`);
  }

  // Fetch nonce and chainID together — chainID is read from the network config
  // rather than hardcoded so crafting works on any network (mainnet/devnet/testnet).
  const [nonce, { chainID }] = await Promise.all([
    getSequence(intent) ?? api.getAccountNonce(intent.sender),
    api.getNetworkConfig(),
  ]);

  // Staking intents leave `value` at 0 (except delegate) and only override the
  // receiver; native transfers set `value` explicitly.
  let receiver = intent.recipient;
  let value = "0";
  const { gasLimit, data } = getGasAndData(intent);
  const assetType = intent.asset.type;

  // Staking intents — identified by type field
  const txType = (intent as StakingTransactionIntent).type ?? "";
  const isRewardsAction = txType === "reDelegateRewards" || txType === "claimRewards";
  const isWithdraw = txType === "withdraw" || txType === "stake.withdraw";

  if (txType === "delegate" || txType === "stake.createAccount") {
    // delegate targets a specific provider contract — recipient is required (as in
    // validateIntent); the guard below rejects a missing/invalid recipient.
    value = String(intent.amount);
  } else if (isRewardsAction || isWithdraw) {
    // withdraw is recipient-optional in validateIntent (like claim/reDelegate), so
    // default the receiver to the staking pool to avoid failing the guard below.
    receiver = intent.recipient || MULTIVERSX_STAKING_POOL;
  } else if (txType === "unDelegate" || txType === "stake.undelegate") {
    // The amount travels in the data field, so `value` stays 0.
  } else if (assetType === "native") {
    value = String(intent.amount);
  } else if (assetType !== "esdt" || !data) {
    throw new Error(`Unsupported asset type: ${assetType}`);
  }

  // Reject a missing/invalid receiver before producing an unsigned tx — send and
  // unDelegate take the recipient verbatim, so a bad address would otherwise
  // serialize into a malformed transaction rejected on broadcast.
  if (!receiver || !isValidAddress(receiver)) {
    throw new Error(`Invalid recipient address: ${receiver}`);
  }

  const providedGasLimit = customFees?.parameters?.gasLimit;
  const effectiveGasLimit =
    typeof providedGasLimit === "bigint" ? Number(providedGasLimit.toString()) : gasLimit;

  const tx: MultiversXProtocolTransaction = {
    nonce,
    value,
    receiver,
    sender: intent.sender,
    gasPrice: GAS_PRICE,
    gasLimit: effectiveGasLimit,
    ...(data ? { data } : {}),
    chainID,
    version: TRANSACTION_VERSION_DEFAULT,
    options: TRANSACTION_OPTIONS_TX_HASH_SIGN,
  };

  const fees = customFees ?? (await estimateFees(intent, { gasLimit: effectiveGasLimit }));

  return {
    transaction: JSON.stringify(tx),
    details: {
      gasLimit: effectiveGasLimit,
      estimatedFee: String(fees.value),
    },
  };
}
