import { Observable } from "rxjs";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { Account, DeviceId, SignOperationEvent, AccountBridge } from "@ledgerhq/types-live";
import { bindAccountModule, rememberCrafted } from "../host";
import { inputPathsOf, sequenceOf, toAccountIntent } from "../intent";
import { getBridgeApi } from "../../bridge";
import { bigNumberToBigIntDeep, buildOptimisticOperation } from "../../utils";
import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import { type GetAddressResult } from "@ledgerhq/ledger-wallet-framework/derivation";
import { log } from "@ledgerhq/logs";
import BigNumber from "bignumber.js";
import { GenericTransaction } from "../../types";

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
        const bound = await bindAccountModule(account, kind, bridgeApi);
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
          const crafted = await bound.locked(() =>
            bound.module.craftTransaction(bound.context, bound.data, intent, { customFees }),
          );
          const unsigned = crafted.transaction;

          /* Notify UI that the device is now showing the tx */
          o.next({ type: "device-signature-requested" });
          /* Sign on Ledger device */
          const txnSig = await signer.signTransaction(derivationPath, unsigned, {
            ...transaction.recipientDomain,
            ...deviceSignOptions,
            ...inputPathsOf(crafted.details),
            derivationMode: account.derivationMode,
          });
          return {
            crafted: {
              ...crafted,
              // What the device signed can differ from what was crafted (see `applyDeviceSignResult`).
              transaction:
                bridgeApi.applyDeviceSignResult?.(unsigned, deviceSignOptions) ?? unsigned,
            },
            txnSig,
            publicKey,
            sequence: sequenceOf(crafted.operation.details),
          };
        });

        /* If the user cancelled inside signerContext */
        if (!signedInfo) return;
        o.next({ type: "device-signature-granted" });

        /* Combine payload + signature for broadcast */
        const combined = await bound.locked(() =>
          bound.module.combine(bound.context, bound.data, signedInfo.crafted, [signedInfo.txnSig], {
            pubkey: signedInfo.publicKey,
          }),
        );
        rememberCrafted(combined, signedInfo.crafted);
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
            signature: combined,
          },
        });
      }

      main().then(
        () => o.complete(),
        e => o.error(e),
      );
    });
