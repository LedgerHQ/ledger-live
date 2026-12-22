import { Bip32PublicKey } from "@stricahq/bip32ed25519";
import chunk from "lodash/chunk";
import range from "lodash/range";
import { resolveKeychainObservableRange, type CardanoCoinConfig } from "../config";
import { getBipPath, getCredentialKey, getExtendedPublicKeyFromHex } from "../logic";
import { CardanoAccount, PaymentChain, PaymentCredential } from "../types";
import * as ApiTypes from "./api-types";
import { getAllTransactionsByKeys } from "./fetchTransactions";

function maxUsedIndexOf(
  transactions: Array<ApiTypes.APITransaction>,
  credentialsByKey: Record<string, PaymentCredential>,
  initialMax: number,
): number {
  return transactions.reduce(
    (maxIndexA, { inputs, outputs }) =>
      [...inputs, ...outputs].reduce(
        (maxIndexB, io) => Math.max(credentialsByKey[io.paymentKey]?.path.index ?? -1, maxIndexB),
        maxIndexA,
      ),
    initialMax,
  );
}

async function getSyncedTransactionsByChain(
  config: CardanoCoinConfig,
  accountPubKey: Bip32PublicKey,
  accountIndex: number,
  chainType: PaymentChain,
  blockHeight: number,
  initialPaymentCredentials: Array<PaymentCredential>,
): Promise<{
  transactions: Array<ApiTypes.APITransaction>;
  latestBlockHeight: number;
  paymentCredentials: Array<PaymentCredential>;
}> {
  const keyChainRange = resolveKeychainObservableRange(config);

  // credentialsMap for efficient use
  const initialPaymentCredentialMap: Record<string, PaymentCredential> = {};
  let maxUsedKeyIndex = -1;
  initialPaymentCredentials.forEach(cred => {
    initialPaymentCredentialMap[cred.key] = cred;
    if (cred.isUsed) maxUsedKeyIndex = cred.path.index;
  });

  const transactions: Array<ApiTypes.APITransaction> = [];
  let latestBlockHeight = 0;

  // fetch transactions for existing keys
  const trxsRes = await Promise.all(
    chunk(Object.keys(initialPaymentCredentialMap), keyChainRange).map(keys =>
      getAllTransactionsByKeys(config, keys, blockHeight),
    ),
  );
  trxsRes.forEach(txRes => {
    transactions.push(...txRes.transactions);
    latestBlockHeight = Math.max(latestBlockHeight, txRes.blockHeight);
  });

  maxUsedKeyIndex = maxUsedIndexOf(transactions, initialPaymentCredentialMap, maxUsedKeyIndex);

  // fetch transactions for new avaialble keys
  let newPaymentCredentialsMap: Record<string, PaymentCredential> = {};
  let lastSyncedKeyIndex = initialPaymentCredentials.length
    ? initialPaymentCredentials[initialPaymentCredentials.length - 1].path.index
    : -1;
  let syncToKeyIndex = maxUsedKeyIndex + keyChainRange;
  while (syncToKeyIndex > lastSyncedKeyIndex) {
    const currentPaymentKeysMap: Record<string, PaymentCredential> = {};
    range(lastSyncedKeyIndex + 1, syncToKeyIndex + 1, 1).forEach(keyIndex => {
      const keyPath = getCredentialKey(
        accountPubKey,
        getBipPath({
          account: accountIndex,
          chain: chainType,
          index: keyIndex,
        }),
      );
      currentPaymentKeysMap[keyPath.key] = {
        isUsed: false,
        key: keyPath.key,
        path: keyPath.path,
      };
    });
    const trxRes = await getAllTransactionsByKeys(
      config,
      Object.keys(currentPaymentKeysMap),
      blockHeight,
    );
    transactions.push(...trxRes.transactions);

    lastSyncedKeyIndex = syncToKeyIndex;
    latestBlockHeight = Math.max(latestBlockHeight, trxRes.blockHeight);
    newPaymentCredentialsMap = Object.assign({}, newPaymentCredentialsMap, currentPaymentKeysMap);
    maxUsedKeyIndex = maxUsedIndexOf(
      trxRes.transactions,
      newPaymentCredentialsMap,
      maxUsedKeyIndex,
    );
    syncToKeyIndex = maxUsedKeyIndex + keyChainRange;
  }

  const availablePaymentCredentialsMap = {
    ...initialPaymentCredentialMap,
    ...newPaymentCredentialsMap,
  };
  transactions.forEach(trx => {
    [...trx.inputs, ...trx.outputs].forEach(io => {
      const credential = availablePaymentCredentialsMap[io.paymentKey];
      if (credential) {
        availablePaymentCredentialsMap[io.paymentKey] = { ...credential, isUsed: true };
      }
    });
  });

  return {
    transactions,
    latestBlockHeight,
    paymentCredentials: Object.values(availablePaymentCredentialsMap).sort(
      (aCred, bCred) => aCred.path.index - bCred.path.index,
    ),
  };
}

export async function getTransactions(
  config: CardanoCoinConfig,
  xpub: string,
  accountIndex: number,
  initialAccount: CardanoAccount | undefined,
  blockHeight: number,
): Promise<{
  transactions: Array<ApiTypes.APITransaction>;
  blockHeight: number;
  externalCredentials: Array<PaymentCredential>;
  internalCredentials: Array<PaymentCredential>;
}> {
  const accountPubKey = getExtendedPublicKeyFromHex(xpub);
  const oldExternalCredentials = initialAccount?.cardanoResources?.externalCredentials || [];
  const oldInternalCredentials = initialAccount?.cardanoResources?.internalCredentials || [];

  const [
    {
      transactions: externalKeyTransactions,
      latestBlockHeight: aBlockHeight,
      paymentCredentials: externalCredentials,
    },
    {
      transactions: internalKeyTransactions,
      latestBlockHeight: bBlockHeight,
      paymentCredentials: internalCredentials,
    },
  ] = await Promise.all([
    getSyncedTransactionsByChain(
      config,
      accountPubKey,
      accountIndex,
      PaymentChain.external,
      blockHeight,
      oldExternalCredentials,
    ),
    getSyncedTransactionsByChain(
      config,
      accountPubKey,
      accountIndex,
      PaymentChain.internal,
      blockHeight,
      oldInternalCredentials,
    ),
  ]);

  return {
    transactions: [...externalKeyTransactions, ...internalKeyTransactions],
    blockHeight: Math.max(aBlockHeight, bBlockHeight),
    externalCredentials,
    internalCredentials,
  };
}
