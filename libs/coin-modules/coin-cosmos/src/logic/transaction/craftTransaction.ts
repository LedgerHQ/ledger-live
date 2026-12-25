import { makeSignDoc, serializeSignDoc, type StdSignDoc } from "@cosmjs/amino";
import {
  CraftedTransaction,
  FeeEstimation,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { txToMessages } from "../../buildTransaction";
import cryptoFactory from "../../chain/chain";
import { type CosmosCoinConfig } from "../../config";
import { CosmosAPI } from "../../network/Cosmos";
import { validateAddress } from "../validateAddress";
import { estimateFees } from "./estimateFees";
import { intentToMessageParams } from "./intentAdapter";

/**
 * Serialized crafted-transaction payload exchanged between {@link craftTransaction}
 * and `combine`. `signable` is the Amino sign-doc the device signs; the remaining
 * fields let `combine` rebuild the protobuf `TxRaw` once the signature is known.
 */
export type CosmosCraftedTransaction = {
  protoMsgs: { typeUrl: string; value: string }[]; // value = base64
  memo: string;
  pubKeyType: string;
  feeAmount: { denom: string; amount: string }[];
  gasLimit: string;
  sequence: string;
  accountNumber: string;
  chainId: string;
  signable: string; // base64(serializeSignDoc) — what the signer signs
};

const UINT64_MAX = 2n ** 64n - 1n;

function toUint64String(value: string): string {
  const text = String(value);
  if (!/^\d+$/.test(text) || BigInt(text) > UINT64_MAX) {
    throw new Error(`craftTransaction: invalid account number ${text}`);
  }
  return BigInt(text).toString();
}

/**
 * Craft an unsigned transaction from an intent. The Cosmos device signs Amino
 * JSON only, so the payload carries the Amino sign-doc (`signable`) plus what
 * `combine` needs to rebuild the protobuf `TxRaw`. Fees: `customFees` or estimated.
 */
export async function craftTransaction(
  config: CosmosCoinConfig,
  api: CosmosAPI,
  currencyId: string,
  intent: TransactionIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  if (!(await validateAddress(intent.sender, { currencyId }))) {
    throw new Error(`cosmos: invalid sender address: ${intent.sender}`);
  }
  const params = intentToMessageParams(intent, currencyId, config.denom);
  const chainInstance = cryptoFactory(currencyId, config);

  const { aminoMsgs, protoMsgs } = txToMessages(params, chainInstance);
  const { accountNumber, sequence, pubKeyType } = await api.getAccount(intent.sender);

  const fees = customFees ?? (await estimateFees(config, currencyId, intent));
  const gasLimitValue = fees.parameters?.gasLimit;
  // customFees.parameters is optional; an empty gas crafts a chain-rejected tx, so fail loudly.
  if (gasLimitValue === undefined || gasLimitValue === null || String(gasLimitValue) === "") {
    throw new Error(
      "craftTransaction: missing gas limit — provide customFees.parameters.gasLimit or omit customFees to estimate",
    );
  }
  const gasLimit = String(gasLimitValue);
  const denom = params.denom;
  const feeAmount = [{ denom, amount: fees.value.toString() }];

  const chainId = (await api.getNodeInfo()).default_node_info.network;

  // makeSignDoc in @cosmjs/amino < 0.39 rejects account numbers above 2^53 - 1 ("Input not in
  // int53 range"), but the field is a uint64 and some chains assign 2^63 and above (VERONA,
  // currency id `xion`, since v32).
  const signDoc: StdSignDoc = {
    ...makeSignDoc(
      aminoMsgs,
      { amount: feeAmount, gas: gasLimit },
      chainId,
      params.memo,
      "0",
      sequence.toString(),
    ),
    account_number: toUint64String(accountNumber),
  };

  const payload: CosmosCraftedTransaction = {
    protoMsgs: protoMsgs.map(m => ({
      typeUrl: m.typeUrl,
      value: Buffer.from(m.value).toString("base64"),
    })),
    memo: params.memo,
    pubKeyType,
    feeAmount,
    gasLimit,
    sequence: sequence.toString(),
    accountNumber: signDoc.account_number,
    chainId,
    signable: Buffer.from(serializeSignDoc(signDoc)).toString("base64"),
  };

  return { transaction: JSON.stringify(payload) };
}
