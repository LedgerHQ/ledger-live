import type { DeviceModelId } from "@ledgerhq/devices";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { AccountBridge, Operation, SignOperationEvent } from "@ledgerhq/types-live";
import { bcs } from "@mysten/sui/bcs";
import { Transaction as SuiTransaction } from "@mysten/sui/transactions";
import { fromBase64, normalizeSuiAddress, toBase64, toHex } from "@mysten/sui/utils";
import BigNumber from "bignumber.js";
import { Observable, type Observer } from "rxjs";
import { resolveContext, type SuiContext } from "../config";
import {
  SuiAddressBalanceAppUpdateRequired,
  SuiInvalidConfigError,
  SuiRawTransactionInvalid,
  SuiRawTransactionResolutionFailed,
  SuiRawTransactionSenderMismatch,
  SuiSponsoredTransactionBroadcastUnsupported,
} from "../errors";
import { buildRawTransaction } from "../network/sdk";
import type { Resolution, SuiAccount, SuiSigner, Transaction } from "../types";
import { toLongStructTag } from "../utils";
import { drawsFromAddressBalance, isSuiAppUnknownError, signWithDevice } from "./signOperation";

function parseRawTransaction(transaction: string): SuiTransaction {
  try {
    // `Transaction.from` reads a string starting with "{" as JSON and any other as base64.
    return SuiTransaction.from(transaction.trimStart());
  } catch (cause) {
    throw new SuiRawTransactionInvalid(undefined, { cause });
  }
}

/** Sender and sponsor checks, run before any network or device call. */
function prepareSender(tx: SuiTransaction, account: SuiAccount, broadcast: boolean | undefined) {
  const { sender, gasData } = tx.getData();
  if (sender && normalizeSuiAddress(sender) !== normalizeSuiAddress(account.freshAddress)) {
    throw new SuiRawTransactionSenderMismatch();
  }
  tx.setSenderIfNotSet(account.freshAddress);

  const sponsored =
    !!gasData.owner &&
    normalizeSuiAddress(gasData.owner) !== normalizeSuiAddress(account.freshAddress);
  if (sponsored && broadcast) {
    throw new SuiSponsoredTransactionBroadcastUnsupported();
  }
}

/**
 * Clear signing can load one token descriptor per signature, so a transaction gets a resolution when
 * exactly one of the non-SUI coin types it moves is in the crypto-assets list; otherwise none, and
 * the device decides.
 */
async function resolveToken(
  account: SuiAccount,
  coinTypes: string[],
  deviceModelId: DeviceModelId | undefined,
  certificateSignatureKind: Resolution["certificateSignatureKind"],
): Promise<Resolution | undefined> {
  const store = getCryptoAssetsStore();
  const known = (
    await Promise.all(
      coinTypes.map(async coinType => {
        const token = await store.findTokenByAddressInCurrency(
          toLongStructTag(coinType),
          account.currency.id,
        );
        return token ? [{ coinType, tokenId: token.id }] : [];
      }),
    )
  ).flat();
  if (known.length !== 1) return undefined;
  const [{ coinType, tokenId }] = known;
  return {
    deviceModelId,
    certificateSignatureKind,
    tokenId,
    tokenAddress: coinType,
  };
}

/**
 * What `fetch` rejects with when the request never gets an answer: "Failed to fetch" (Chromium,
 * desktop), "fetch failed" (Node), "Network request failed" (React Native). Any other TypeError is a
 * defect, not the network.
 */
const FETCH_FAILURE = /^(failed to fetch|fetch failed|network request failed)$/i;

/**
 * gRPC statuses that mean the node or the connection failed. Any other status (`INVALID_ARGUMENT`,
 * `NOT_FOUND`, …) is about the transaction, as GraphQL reports it.
 */
const GRPC_TRANSPORT_CODES = new Set([
  "UNAVAILABLE",
  "DEADLINE_EXCEEDED",
  "RESOURCE_EXHAUSTED",
  "CANCELLED",
]);

/**
 * The node could not be reached or answered with an error (offline, timeout, HTTP or gRPC
 * failure), as opposed to the transaction itself failing to resolve.
 */
function isTransportError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  switch (error.name) {
    case "TypeError":
      return FETCH_FAILURE.test(error.message);
    case "SuiGraphQLRequestError":
    case "AbortError":
      return true;
    case "RpcError":
      // The gRPC-web transport wraps a failed fetch as INTERNAL, keeping its message.
      return (
        GRPC_TRANSPORT_CODES.has(String((error as { code?: unknown }).code)) ||
        FETCH_FAILURE.test(error.message)
      );
    default:
      return false;
  }
}

/** The dApp knows the intent of a raw transaction and Ledger Live does not, so the operation is a placeholder. */
function placeholderOperation(account: SuiAccount): Operation {
  const hash = "";
  return {
    id: encodeOperationId(account.id, hash, "OUT"),
    hash,
    type: "OUT",
    value: new BigNumber(0),
    fee: new BigNumber(0),
    extra: {},
    blockHash: null,
    blockHeight: null,
    senders: [account.freshAddress],
    recipients: [],
    accountId: account.id,
    date: new Date(),
  };
}

/** Hex of the BCS `SenderSignedData` holding the transaction and its single signature. */
function serializeSignedTransaction(unsigned: Uint8Array, serializedSignature: string): string {
  return toHex(
    bcs.SenderSignedData.serialize([
      {
        intentMessage: {
          intent: {
            scope: { TransactionData: true },
            version: { V0: true },
            appId: { Sui: true },
          },
          value: bcs.TransactionData.parse(unsigned),
        },
        txSignatures: [fromBase64(serializedSignature)],
      },
    ]).toBytes(),
  );
}

async function performSignRawOperation(
  signerContext: SignerContext<SuiSigner>,
  context: SuiContext,
  {
    account,
    deviceId,
    transaction,
    broadcast,
    deviceModelId,
    certificateSignatureKind,
  }: Parameters<AccountBridge<Transaction, SuiAccount>["signRawOperation"]>[0],
  observer: Observer<SignOperationEvent>,
  isCancelled: () => boolean,
): Promise<void> {
  const tx = parseRawTransaction(transaction);
  prepareSender(tx, account, broadcast);

  const resolvedContext = await resolveContext(context, account.currency.id);
  const built = await buildRawTransaction(resolvedContext, tx).catch(cause => {
    // A transport or config failure says nothing about the transaction, so it is rethrown as is.
    throw isTransportError(cause) || cause instanceof SuiInvalidConfigError
      ? cause
      : new SuiRawTransactionResolutionFailed(undefined, { cause });
  });
  const unsigned = built.serialized;
  const resolution = await resolveToken(
    account,
    built.coinTypes,
    deviceModelId,
    certificateSignatureKind,
  );

  // Building and token lookup are async: a flow closed meanwhile must not prompt the device.
  if (isCancelled()) return;

  observer.next({ type: "device-signature-requested" });

  // The device opens asynchronously and unsubscribing doesn't stop it, so check again once it's open.
  const signed = await signerContext(deviceId, suiSigner =>
    isCancelled()
      ? Promise.resolve(undefined)
      : signWithDevice(resolvedContext, account, suiSigner, {
          unsigned,
          objects: built.bcsObjects,
          ...(resolution ? { resolution } : {}),
        }),
  ).catch(error => {
    if (isSuiAppUnknownError(error) && drawsFromAddressBalance(unsigned)) {
      throw new SuiAddressBalanceAppUpdateRequired();
    }
    throw error;
  });

  if (isCancelled() || !signed) return;

  observer.next({ type: "device-signature-granted" });

  observer.next({
    type: "signed",
    signedOperation: {
      operation: placeholderOperation(account),
      signature: serializeSignedTransaction(unsigned, signed.signature),
      rawData: { unsigned: toBase64(unsigned), serializedSignature: signed.signature },
    },
  });
}

/**
 * Signs a transaction built by a dApp (Wallet API `transaction.signRaw`).
 *
 * `transaction` is either a serialized `Transaction` JSON (`Transaction.toJSON()`) or the base64 of
 * BCS `TransactionData`. The dApp's commands are kept, except that `tx.build` expands SDK intents
 * such as `coinWithBalance` into the commands they stand for. Gas price, budget, payment and object
 * versions are resolved only when the dApp left them unset. The sender must be the account, or unset.
 *
 * The signed result is, in `signature`, the hex of the BCS `SenderSignedData` (transaction data plus
 * one signature). A consumer such as a WalletConnect handler decodes it with
 * `bcs.SenderSignedData` to get the transaction bytes and the serialized signature. `rawData` keeps
 * the base64 transaction bytes and the bare serialized signature so `broadcast` can execute it.
 *
 * A sponsored transaction (gas owner other than the sender) can be signed but not broadcast, since
 * the sponsor's signature is missing.
 */
export const buildSignRawOperation =
  (
    signerContext: SignerContext<SuiSigner>,
    context: SuiContext,
  ): AccountBridge<Transaction, SuiAccount>["signRawOperation"] =>
  params =>
    new Observable(observer => {
      let cancelled = false;
      performSignRawOperation(signerContext, context, params, observer, () => cancelled).then(
        () => observer.complete(),
        e => observer.error(e),
      );
      return () => {
        cancelled = true;
      };
    });

export default buildSignRawOperation;
