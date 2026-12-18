import { Observable } from "rxjs";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { Account, DeviceId, SignOperationEvent, AccountBridge } from "@ledgerhq/types-live";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { getBridgeApi } from "./bridge";
import { encodeCrafted } from "@features/platform-coin-modules";
import { inputPathsOf, sequenceOf, toAccountIntent } from "./account-module/intent";
import { accountModuleOf } from "./account-module/route";
import {
  bigNumberToBigIntDeep,
  buildOptimisticOperation,
  nextSequenceWithPending,
  transactionToIntent,
} from "./utils";
import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import { type GetAddressResult } from "@ledgerhq/ledger-wallet-framework/derivation";
import { log } from "@ledgerhq/logs";
import BigNumber from "bignumber.js";
import { GenericTransaction } from "./types";

/**
 * Sign Transaction with Ledger hardware
 */
export const genericSignOperation =
  (network: string, kind: string) =>
  (signerContext: SignerContext<any>): AccountBridge<GenericTransaction>["signOperation"] =>
  ({
    account,
    transaction,
    deviceId,
  }: {
    account: Account;
    transaction: GenericTransaction;
    deviceId: DeviceId;
  }): Observable<SignOperationEvent> =>
    new Observable(o => {
      async function main() {
        const bridgeApi = await getBridgeApi(account.currency, network);
        if (!transaction.fees) throw new FeeNotLoaded();
        const bound = await accountModuleOf(account, kind, bridgeApi);
        const customFees = bigNumberToBigIntDeep({
          value: transaction.fees ?? new BigNumber(0),
          parameters: {
            // The last estimation's telemetry, for a family that opted in — see
            // `BridgeApi.forwardsFeeParametersToCraft` for why it is not always-on.
            //
            // Spread first, and every field below is written unconditionally, so the framework's own
            // value wins any collision — including when it is `undefined`, which
            // `bigNumberToBigIntDeep` then drops, leaving the key absent.
            ...(bridgeApi.forwardsFeeParametersToCraft ? transaction.feeParameters : undefined),
            // A deliberate fee override; `prepareTransaction` sets it only when the user picks a
            // custom fee, and clears `feeParameters` on that path unless send-max forces an
            // estimate too — so a module resolving a ceiling must prefer this over the spread.
            fees: transaction.customFees?.parameters?.fees,
            feesStrategy: transaction.feesStrategy ?? undefined,
            sponsored: transaction.sponsored,
            gasLimit: transaction.customGasLimit ?? transaction.gasLimit,
            gasPrice: transaction.gasPrice,
            maxFeePerGas: transaction.maxFeePerGas,
            maxPriorityFeePerGas: transaction.maxPriorityFeePerGas,
            additionalFees: transaction.additionalFees,
          },
        });
        // amount is already finalized by prepareTransaction; sign it as-is
        const signedInfo = await signerContext(deviceId, async signer => {
          const derivationPath = account.freshAddressPath;
          // Resolved once: `applyDeviceSignResult` is handed this very object after signing.
          const deviceSignOptions = bridgeApi.getDeviceSignOptions?.(transaction, account);
          const { publicKey } = (await signer.getAddress(derivationPath, {
            ...deviceSignOptions,
            derivationMode: account.derivationMode,
          })) as GetAddressResult;

          let unsigned: string;
          let sequence: bigint | undefined;
          let inputPaths: { inputPaths?: string[] } = {};
          let combine: (
            signed: string,
            txnSig: string,
            pubkey: string,
          ) => Promise<{ signature: string; rawData?: Record<string, unknown> }>;
          if (bound) {
            const intent = {
              ...toAccountIntent(
                account,
                { ...transaction },
                bridgeApi.computeIntentType,
                bridgeApi.buildIntentData,
              ),
              // The amount is final: a send-max resolved again here could differ from the reviewed one.
              useAllAmount: false,
              senderPublicKey: publicKey,
            };
            /* Craft unsigned blob via the account module, which picks the sequence or the inputs */
            const crafted = await bound.locked(() =>
              bound.module.craftTransaction(bound.context, bound.data, intent, { customFees }),
            );
            unsigned = crafted.transaction;
            sequence = sequenceOf(crafted.operation.details);
            inputPaths = inputPathsOf(crafted.details);
            combine = async (signed, txnSig, pubkey) => {
              const signedCraft = { ...crafted, transaction: signed };
              const combined = await bound.locked(() =>
                bound.module.combine(bound.context, bound.data, signedCraft, [txnSig], { pubkey }),
              );
              // The broadcast needs what was crafted: it travels with the signed operation.
              return {
                signature: combined,
                rawData: { accountModule: encodeCrafted(signedCraft) },
              };
            };
          } else {
            const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
            const context = buildContext(account.currency.id);
            const transactionIntent = transactionToIntent(
              account,
              { ...transaction },
              bridgeApi.computeIntentType,
              intent => coinModuleApi.craftTransactionData(context, intent),
              bridgeApi.buildIntentData,
            );
            transactionIntent.senderPublicKey = publicKey;

            if (typeof transactionIntent.sequence !== "bigint" || transactionIntent.sequence < 0n) {
              // The network sequence source lags behind a just-broadcast tx, so combine it with
              // locally-tracked pending operations to avoid reusing a nonce on rapid consecutive sends.
              const networkSequence = await coinModuleApi.getNextSequence(
                context,
                transactionIntent.sender,
              );
              transactionIntent.sequence = nextSequenceWithPending(
                account.pendingOperations ?? [],
                networkSequence,
              );
            }

            /* Craft unsigned blob via coin-framework */
            ({ transaction: unsigned } = await coinModuleApi.craftTransaction(
              context,
              transactionIntent,
              { customFees },
            ));
            sequence = transactionIntent.sequence;
            combine = async (signed, txnSig, pubkey) => ({
              signature: await coinModuleApi.combine(context, signed, [txnSig], { pubkey }),
            });
          }

          /* Notify UI that the device is now showing the tx */
          o.next({ type: "device-signature-requested" });
          /* Sign on Ledger device */
          const txnSig = await signer.signTransaction(derivationPath, unsigned, {
            ...transaction.recipientDomain,
            ...deviceSignOptions,
            ...inputPaths,
            derivationMode: account.derivationMode,
          });
          return {
            // What the device signed can differ from what was crafted (see `applyDeviceSignResult`).
            unsigned: bridgeApi.applyDeviceSignResult?.(unsigned, deviceSignOptions) ?? unsigned,
            txnSig,
            publicKey,
            sequence,
            combine,
          };
        });

        /* If the user cancelled inside signerContext */
        if (!signedInfo) return;
        o.next({ type: "device-signature-granted" });

        /* Combine payload + signature for broadcast */
        const { signature, rawData } = await signedInfo.combine(
          signedInfo.unsigned,
          signedInfo.txnSig,
          signedInfo.publicKey,
        );
        const operation = buildOptimisticOperation(
          account,
          transaction,
          signedInfo.sequence,
          bridgeApi.describeOptimisticOperation,
        );
        if (!operation.id) {
          log("Generic coin-framework", "buildOptimisticOperation", operation);
        }
        // NOTE: we set the transactionSequenceNumber before on the operation
        // now that we create it in craftTransaction, we might need to return it back from craftTransaction also
        o.next({
          type: "signed",
          signedOperation: {
            operation,
            signature,
            ...(rawData ? { rawData } : {}),
          },
        });
      }

      main().then(
        () => o.complete(),
        e => o.error(e),
      );
    });
