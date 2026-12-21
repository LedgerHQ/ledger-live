/* eslint-disable no-console */
import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { Observable } from "rxjs";
import type { PolkadotContext } from "../config";
import { resolveSignPayload, signExtrinsic } from "../logic";
import type { PolkadotAccount, PolkadotSigner, Transaction } from "../types";
import { buildOptimisticOperation } from "./buildOptimisticOperation";
import { buildTransaction } from "./buildTransaction";
import { calculateAmount } from "./utils";

/**
 * Sign Transaction with Ledger hardware
 */
export const buildSignOperation =
  (
    signerContext: SignerContext<PolkadotSigner>,
    context: PolkadotContext,
  ): AccountBridge<Transaction, PolkadotAccount>["signOperation"] =>
  ({ account, deviceId, transaction }) =>
    new Observable(o => {
      async function main() {
        o.next({
          type: "device-signature-requested",
        });

        if (!transaction.fees) {
          throw new FeeNotLoaded();
        }

        const config = await context.config(account.currency.id);

        // Ensure amount is filled when useAllAmount
        const transactionToSign = {
          ...transaction,
          amount: calculateAmount({
            config,
            account,
            transaction,
          }),
        };
        const coreTx = await buildTransaction(context, account, transactionToSign);
        const { unsigned, payload, metadataBlob } = await resolveSignPayload(
          config,
          coreTx,
          account.currency.id,
        );

        const r = await signerContext(deviceId, signer =>
          signer.sign(account.freshAddressPath, payload, metadataBlob),
        );

        const signed = await signExtrinsic(unsigned, r.signature, coreTx.registry);
        o.next({
          type: "device-signature-granted",
        });
        const operation = buildOptimisticOperation(
          account,
          transactionToSign,
          transactionToSign.fees ?? new BigNumber(0),
        );
        o.next({
          type: "signed",
          signedOperation: {
            operation,
            signature: signed,
          },
        });
      }

      main().then(
        () => o.complete(),
        e => o.error(e),
      );
    });

export default buildSignOperation;
