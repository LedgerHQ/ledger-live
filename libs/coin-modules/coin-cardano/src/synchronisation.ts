import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import { encodeAccountId, getSyncHash } from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  AccountShapeInfo,
  GetAccountShape,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { inferSubOperations } from "@ledgerhq/ledger-wallet-framework/serialization/index";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { Operation, OperationType, TokenAccount, AccountId } from "@ledgerhq/types-live";
import { utils as TyphonUtils } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import uniqBy from "lodash/uniqBy";
import { APITransaction } from "./api/api-types";
import { getDelegationInfo } from "./api/getDelegationInfo";
import { withDRepStatus } from "./logic/dReps";
import { fetchNetworkInfo } from "./api/getNetworkInfo";
import { getTransactions } from "./api/getTransactions";
import { buildSubAccounts } from "./buildSubAccounts";
import { mergeRefetchedOperations } from "./mergeRefetchedOperations";
import {
  calculateMinAdaForTokens,
  computeAdaBalance,
  findOwnedStakeDelegation,
  findStakeDeRegistration,
  findStakeRegistration,
  findVoteDelegation,
  findWithdrawal,
  getAccountChange,
  getAccountStakeCredential,
  getBaseAddress,
  getBipPathString,
  getMemoFromTx,
  getOperationType,
  getOutputIndex,
  isFailedTransaction,
  isHexString,
  isUtxoModelCurrent,
  mergeTokens,
} from "./logic";
import { getNetworkParameters } from "./networks";
import { CardanoSigner } from "./signer";
import {
  CARDANO_UTXO_MODEL_VERSION,
  CardanoAccount,
  CardanoOperation,
  CardanoOperationExtra,
  CardanoOutput,
  PaymentCredential,
  ProtocolParams,
  StakeCredential,
} from "./types";
import { buildSyncHash, resolveKeychainObservableRange, type CardanoContext } from "./config";

export const makeGetAccountShape =
  (
    signerContext: SignerContext<CardanoSigner>,
    context: CardanoContext,
  ): GetAccountShape<CardanoAccount> =>
  async (info, { blacklistedTokenIds }) => {
    const {
      currency,
      index: accountIndex,
      derivationMode,
      initialAccount,
      deviceId,
      derivationPath,
    } = info;
    const rootPath = derivationPath.split("/", 2).join("/");
    const accountPath = `${rootPath}/${accountIndex}'`;

    const paramXpub = initialAccount?.xpub;
    let xpub;
    if (!paramXpub) {
      if (deviceId === undefined || deviceId === null) {
        // deviceId not provided
        throw new Error("deviceId required to generate the xpub");
      }
      const extendedPubKeyRes = await signerContext(deviceId, signer =>
        signer.getPublicKey(accountPath),
      );
      xpub = `${extendedPubKeyRes.publicKeyHex}${extendedPubKeyRes.chainCodeHex}`;
    } else {
      xpub = paramXpub;
    }
    const accountId = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      xpubOrAddress: xpub,
      derivationMode,
    });

    // when new tokens are added / blacklist changes, we need to sync again because we need to go through all operations again
    const config = await context.config(currency.id);
    const syncHash = buildSyncHash(
      await getSyncHash(currency.id, blacklistedTokenIds),
      resolveKeychainObservableRange(config),
    );
    const outdatedSyncHash = initialAccount?.syncHash !== syncHash;

    const requiredConfirmations = 90;

    const oldOperations = initialAccount?.operations || [];
    const lastBlockHeight = oldOperations.length ? (oldOperations[0].blockHeight || 0) + 1 : 0;

    const storedUtxosOutdated = !isUtxoModelCurrent(initialAccount?.cardanoResources);

    const syncFromBlockHeight =
      outdatedSyncHash || storedUtxosOutdated
        ? 0
        : lastBlockHeight > requiredConfirmations
          ? lastBlockHeight - requiredConfirmations
          : 0;

    const {
      transactions: newTransactions,
      blockHeight,
      externalCredentials,
      internalCredentials,
    } = await getTransactions(config, xpub, accountIndex, initialAccount, syncFromBlockHeight);

    const accountCredentialsMap = [...externalCredentials, ...internalCredentials].reduce(
      (finalMap, cred) => {
        finalMap[cred.key] = cred;
        return finalMap;
      },
      {} as Record<string, PaymentCredential>,
    );

    const stableOperationsByIds: Record<string, Operation> = {};
    (initialAccount?.operations || []).forEach(o => {
      if ((o.blockHeight as number) < syncFromBlockHeight) {
        stableOperationsByIds[o.hash] = o;
      }
    });

    const stableUtxos = (initialAccount?.cardanoResources?.utxos || []).filter(
      u => stableOperationsByIds[u.hash],
    );

    const utxos = prepareUtxos(newTransactions, stableUtxos, accountCredentialsMap);
    const utxosSum = utxos.reduce((total, u) => total.plus(u.amount), new BigNumber(0));
    const tokenBalance = mergeTokens(utxos.map(u => u.tokens).flat());
    const subAccounts = (
      await buildSubAccounts({
        initialAccount,
        parentAccountId: accountId,
        parentCurrency: currency,
        newTransactions,
        tokens: tokenBalance,
        accountCredentialsMap,
      })
    ).filter(a => !blacklistedTokenIds?.includes(a.token.id));

    const stakeCredential = getAccountStakeCredential(xpub, accountIndex);
    const networkParams = getNetworkParameters(currency.id);
    const freshAddresses = externalCredentials
      .filter(c => !c.isUsed)
      .map(c => ({
        derivationPath: getBipPathString(c.path),
        address: getBaseAddress({
          networkId: networkParams.networkId,
          paymentCred: c,
          stakeCred: stakeCredential,
        }).getBech32(),
      }));
    const getDelegation = async () =>
      withDRepStatus(config, await getDelegationInfo(config, stakeCredential.key));
    const [cardanoNetworkInfo, delegationInfo] = await Promise.all([
      fetchNetworkInfo(config),
      getDelegation(),
    ]);

    const minAdaForTokens = calculateMinAdaForTokens(
      freshAddresses[0].address,
      tokenBalance,
      cardanoNetworkInfo.protocolParams.utxoCostPerByte,
    );
    const { total: totalBalance, spendable: spendableBalance } = computeAdaBalance({
      utxosSum,
      minAdaForTokens,
      rewards: delegationInfo?.rewards ?? new BigNumber(0),
    });

    const newOperations = newTransactions.map(t =>
      mapTxToAccountOperation(
        t,
        accountId,
        accountCredentialsMap,
        stakeCredential,
        subAccounts,
        info,
        cardanoNetworkInfo.protocolParams,
      ),
    );

    const operations = mergeRefetchedOperations(
      oldOperations,
      newOperations,
      newTransactions.map(t => t.hash),
    );

    return {
      id: accountId,
      xpub,
      balance: totalBalance,
      spendableBalance,
      operations: operations,
      syncHash,
      subAccounts,
      freshAddress: freshAddresses[0].address,
      freshAddressPath: freshAddresses[0].derivationPath,
      blockHeight,
      cardanoResources: {
        utxos,
        externalCredentials,
        internalCredentials,
        delegation: delegationInfo,
        protocolParams: cardanoNetworkInfo.protocolParams,
        utxoModelVersion: CARDANO_UTXO_MODEL_VERSION,
      },
    };
  };

export function mapTxToAccountOperation(
  tx: APITransaction,
  accountId: AccountId,
  accountCredentialsMap: Record<string, PaymentCredential>,
  stakeCredential: StakeCredential,
  subAccounts: Array<TokenAccount>,
  accountShapeInfo: AccountShapeInfo,
  protocolParams: ProtocolParams,
): CardanoOperation {
  const accountChange = getAccountChange(tx, accountCredentialsMap);
  const networkParams = getNetworkParameters(accountShapeInfo.currency.id);

  const subOperations = inferSubOperations(tx.hash, subAccounts);
  const memo = getMemoFromTx(tx);
  const extra: CardanoOperationExtra = {};
  if (memo) {
    extra.memo = memo;
  }

  let operationValue = accountChange.ada;

  // Stake registration deposit, de-registration refund, and reward withdrawal are
  // detected via the shared logic.ts helpers (same source of truth as the
  // CoinModule listOperations path), which cover both pre-Conway and Conway
  // certificates and return the raw lovelace amount. The bridge formats it for
  // display and adjusts the operation value (deposit is informational; refund and
  // rewards reduce the spendable change).
  const deposit = findStakeRegistration(
    tx,
    stakeCredential.key,
    networkParams.networkId,
    protocolParams.stakeKeyDeposit,
  );
  if (deposit) {
    extra.deposit = formatCurrencyUnit(accountShapeInfo.currency.units[0], new BigNumber(deposit), {
      showCode: true,
      disableRounding: true,
    });
  }

  const refund = findStakeDeRegistration(
    tx,
    stakeCredential.key,
    networkParams.networkId,
    protocolParams.stakeKeyDeposit,
  );
  if (refund) {
    operationValue = operationValue.minus(refund);
    extra.refund = formatCurrencyUnit(accountShapeInfo.currency.units[0], new BigNumber(refund), {
      showCode: true,
      disableRounding: true,
    });
  }

  const rewards = findWithdrawal(tx, stakeCredential.key);
  if (rewards) {
    operationValue = operationValue.minus(rewards);
    extra.rewards = formatCurrencyUnit(accountShapeInfo.currency.units[0], new BigNumber(rewards), {
      showCode: true,
      disableRounding: true,
    });
  }

  // Only certificates of this account's stake key classify the operation. A vote delegation next to
  // a pool (un)delegation (the automatic Abstain) keeps the pool type. A vote in a transaction that
  // credits the account (funded by someone else) stays IN.
  const voteDelegation = findVoteDelegation(tx, stakeCredential.key, networkParams.networkId);
  const voteTarget = voteDelegation?.voteTarget;
  let mainOperationType: OperationType;
  if (findOwnedStakeDelegation(tx, stakeCredential.key)) {
    mainOperationType = "DELEGATE";
    if (voteTarget && voteTarget.type !== "abstain") {
      extra.voteTarget = voteTarget;
    }
  } else if (refund !== undefined) {
    mainOperationType = "UNDELEGATE";
  } else if (voteDelegation && !operationValue.isGreaterThan(0)) {
    mainOperationType = "DELEGATE_VOTE";
    if (voteTarget) {
      extra.voteTarget = voteTarget;
    }
  } else {
    mainOperationType = getOperationType({
      valueChange: operationValue,
      fees: new BigNumber(tx.fees),
      withdrawsRewards: Number(rewards) > 0 && !isFailedTransaction(tx),
    });
  }

  return {
    accountId,
    id: encodeOperationId(accountId, tx.hash, mainOperationType),
    hash: tx.hash,
    type: mainOperationType,
    fee: new BigNumber(tx.fees),
    value: operationValue.absoluteValue(),
    senders: tx.inputs.map(i =>
      isHexString(i.address)
        ? TyphonUtils.getAddressFromHex(Buffer.from(i.address, "hex")).getBech32()
        : i.address,
    ),
    recipients: tx.outputs.map(o =>
      isHexString(o.address)
        ? TyphonUtils.getAddressFromHex(Buffer.from(o.address, "hex")).getBech32()
        : o.address,
    ),
    subOperations,
    blockHeight: tx.blockHeight,
    date: new Date(tx.timestamp),
    hasFailed: isFailedTransaction(tx),
    extra: extra,
    blockHash: undefined,
  };
}

function prepareUtxos(
  newTransactions: Array<APITransaction>,
  stableUtxos: Array<CardanoOutput>,
  accountCredentialsMap: Record<string, PaymentCredential>,
): Array<CardanoOutput> {
  const newUtxos: Array<CardanoOutput> = [];
  // spentUtxoKey = txId#index
  const spentUtxoKeys: Set<string> = new Set();

  newTransactions.forEach(t => {
    t.inputs.forEach(i => {
      const cred = accountCredentialsMap[i.paymentKey];
      if (cred) spentUtxoKeys.add(`${i.txId}#${i.index}`);
    });

    t.outputs.forEach((o, position) => {
      const cred = accountCredentialsMap[o.paymentKey];
      const index = getOutputIndex(t, position);
      if (cred && index !== undefined) {
        newUtxos.push({
          hash: t.hash,
          index,
          address: o.address,
          amount: new BigNumber(o.value),
          tokens: o.tokens.map(token => ({
            assetName: token.assetName,
            policyId: token.policyId,
            amount: new BigNumber(token.value),
          })),
          paymentCredential: {
            key: o.paymentKey,
            path: cred.path,
          },
        });
      }
    });
  });

  const utxos = uniqBy([...stableUtxos, ...newUtxos], u => `${u.hash}#${u.index}`).filter(
    u => !spentUtxoKeys.has(`${u.hash}#${u.index}`),
  );

  return utxos;
}
