import { FeeNotLoaded, UpdateYourApp } from "@ledgerhq/ledger-wallet-framework/errors";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { AccountBridge, SignOperationEvent } from "@ledgerhq/types-live";
import { Bip32PublicKey } from "@stricahq/bip32ed25519";
import { Transaction as TyphonTransaction, types as TyphonTypes } from "@stricahq/typhonjs";
import { Observable } from "rxjs";
import { buildOptimisticOperation } from "./buildOptimisticOperation";
import { buildTransaction } from "./buildTransaction";
import { CardanoInvalidProtoParams } from "./errors";
import { getExtendedPublicKeyFromHex } from "./logic";
import { getNetworkParameters } from "./networks";
import { CardanoAppVersion, CardanoSigner, Witness } from "./signer";
import type { CardanoAccount, Transaction } from "./types";
import typhonSerializer from "./typhonSerializer";

/**
 * Sign Transaction with Ledger hardware
 */
export const buildSignOperation =
  (
    signerContext: SignerContext<CardanoSigner>,
  ): AccountBridge<Transaction, CardanoAccount>["signOperation"] =>
  ({ account, deviceId, transaction }): Observable<SignOperationEvent> =>
    new Observable(o => {
      async function main() {
        o.next({ type: "device-signature-requested" });

        if (!transaction.fees) {
          throw new FeeNotLoaded();
        }

        if (!transaction.protocolParams) {
          throw new CardanoInvalidProtoParams();
        }

        const unsignedTransaction = await buildTransaction(account, transaction);
        const signerTransaction = typhonSerializer(unsignedTransaction, account.index);

        const networkParams = getNetworkParameters(account.currency.id);
        const signedData = await signerContext(deviceId, async signer => {
          if (transaction.mode === "voteDelegate" && transaction.voteTarget?.type === "drep") {
            await assertAppShowsCip129DRepIds(signer, account);
          }
          return signer.sign({
            transaction: signerTransaction,
            networkParams,
          });
        });

        const accountPubKey = getExtendedPublicKeyFromHex(account.xpub as string);
        const signed = signTx(unsignedTransaction, accountPubKey, signedData.witnesses);

        o.next({ type: "device-signature-granted" });

        const operation = buildOptimisticOperation(account, unsignedTransaction, transaction);

        o.next({
          type: "signed",
          signedOperation: {
            operation,
            signature: signed.payload,
          },
        });
      }
      main().then(
        () => o.complete(),
        e => o.error(e),
      );
    });

/**
 * Ledger Wallet shows DRep IDs in CIP-129 form. The Cardano app does too only from 8.0.10; older
 * versions show the CIP-105 form, so the user could not check the target on the device. Abstain and
 * No Confidence have no ID, and Nano S, stuck on 7.1.4, needs Abstain to undelegate.
 */
const MIN_APP_VERSION_CIP129: CardanoAppVersion = { major: 8, minor: 0, patch: 10 };

const isOlderThan = (v: CardanoAppVersion, min: CardanoAppVersion): boolean => {
  if (v.major !== min.major) return v.major < min.major;
  if (v.minor !== min.minor) return v.minor < min.minor;
  return v.patch < min.patch;
};

async function assertAppShowsCip129DRepIds(
  signer: CardanoSigner,
  account: CardanoAccount,
): Promise<void> {
  const version = await signer.getAppVersion();
  if (isOlderThan(version, MIN_APP_VERSION_CIP129)) {
    throw new UpdateYourApp(undefined, { managerAppName: account.currency.managerAppName });
  }
}

/**
 * Adds signatures to unsigned transaction
 */
const signTx = (
  unsignedTransaction: TyphonTransaction,
  accountKey: Bip32PublicKey,
  witnesses: Array<Witness>,
) => {
  witnesses.forEach(witness => {
    const [, , , chainType, index] = witness.path;
    const publicKey = accountKey.derive(chainType).derive(index).toPublicKey().toBytes();
    const vKeyWitness: TyphonTypes.VKeyWitness = {
      signature: Buffer.from(witness.witnessSignatureHex, "hex"),
      publicKey: Buffer.from(publicKey),
    };
    unsignedTransaction.addWitness(vKeyWitness);
  });

  return unsignedTransaction.buildTransaction();
};
