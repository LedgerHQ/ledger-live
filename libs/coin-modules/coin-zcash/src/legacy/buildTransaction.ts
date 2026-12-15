import BigNumber from "bignumber.js";
import wallet, { Merge, type Account as WalletAccount } from "@ledgerhq/wallet-btc/index";
import type { TransactionInfo } from "@ledgerhq/wallet-btc/index";
import type { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { ZcashContext } from "../config";
import type { Transaction, ZcashAccount } from "../types/bridge";
import { bindExplorer } from "../bridge/explorer";
import { getWalletAccount } from "../bridge/getWalletAccount";
import { resolveTransparentUtxos } from "../bridge/statusHelpers";
import { ZcashPreparedBuildMismatch, ZcashV7FundsNotSpendable } from "../types/errors";
import { selectTransparentInputs } from "../logic/coin-selection";
import { FixedSelection, type Outpoint } from "./fixedSelection";
import { classifySourceOutpoints, type SourceClassification } from "./v7Sources";
import { buildAtZip317Rate, zcashSafeFeePerByte, type PricedBuild } from "./fees";

// Non-final: the sequence a send that is not replaceable carries.
const SEQUENCE_FINAL = 0xffffffff;

/**
 * The account's wallet-btc engine, pointed at the explorer the coin config
 * names (a deserialized account carries none until it is bound).
 */
export async function resolveWalletAccount(
  context: ZcashContext,
  account: ZcashAccount,
  currency: CryptoCurrency = account.currency,
): Promise<WalletAccount> {
  const config = await context.config(currency.id);
  return bindExplorer(getWalletAccount(account), currency, config);
}

/**
 * Selects the inputs and the change of a transparent send with wallet-btc, as
 * coin-bitcoin does. Zcash spends P2PKH only: no RBF, no custom picking.
 */
async function buildAtRate(
  logger: Logger,
  walletAccount: WalletAccount,
  transaction: Transaction,
  feePerByte: BigNumber,
  excluded: Outpoint[],
): Promise<TransactionInfo> {
  const { recipient, useAllAmount } = transaction;
  const rate = feePerByte.toNumber(); //!\ wallet-btc handles fees as a JS number

  const amount = useAllAmount
    ? await wallet.estimateAccountMaxSpendable(logger, walletAccount, rate, excluded, [recipient])
    : transaction.amount;

  return walletAccount.xpub.buildTx(logger, {
    destAddress: recipient,
    amount,
    feePerByte: rate,
    changeAddress: await walletAccount.xpub.getNewAddress(1, 1),
    utxoPickingStrategy: new Merge(walletAccount.xpub.crypto, walletAccount.xpub.derivationMode, [
      ...excluded,
    ]),
    sequence: SEQUENCE_FINAL,
  });
}

/**
 * Builds the transaction at the rate that makes it pay exactly what ZIP-317 asks, from the outputs
 * the device can spend: neither the V7-funded outputs nor those whose source is unknown. When the
 * rest cannot fund it but the V7-funded outputs would have, the refusal says so rather than
 * reporting a plain shortfall.
 *
 * wallet-btc reads the account's outputs again while it builds, so a sync running meanwhile can
 * hand it one that was never classified. Such a build is redone once on a fresh classification,
 * then refused.
 */
export async function buildLegacyTransaction(
  logger: Logger,
  walletAccount: WalletAccount,
  transaction: Transaction,
  marginalFee: number,
): Promise<PricedBuild> {
  for (let attempt = 0; attempt < MAX_BUILD_ATTEMPTS; attempt++) {
    const { spendable, v7Funded, unclassified } = await classifySourceOutpoints(walletAccount);
    const priced = await buildSpendable(logger, walletAccount, transaction, marginalFee, {
      v7Funded,
      unclassified,
    });
    const known = new Set(spendable.map(outpointKey));
    const spendsOnlyClassified = priced.txInfo.inputs.every(input =>
      known.has(outpointKey({ hash: input.output_hash ?? "", outputIndex: input.output_index })),
    );
    if (spendsOnlyClassified) return priced;
  }
  throw new ZcashPreparedBuildMismatch();
}

const MAX_BUILD_ATTEMPTS = 2;

/**
 * Builds without the V7-funded and unclassified sources. When that falls short, the
 * V7-funded sources are named as the cause only if they would have covered the send.
 */
async function buildSpendable(
  logger: Logger,
  walletAccount: WalletAccount,
  transaction: Transaction,
  marginalFee: number,
  { v7Funded, unclassified }: Pick<SourceClassification, "v7Funded" | "unclassified">,
): Promise<PricedBuild> {
  try {
    return await buildFromClassified(logger, walletAccount, transaction, marginalFee, [
      ...v7Funded,
      ...unclassified,
    ]);
  } catch (error) {
    if ((error as Error).name !== "NotEnoughBalance" || v7Funded.length === 0) throw error;
    const fundedWithV7 = await canBuild(
      logger,
      walletAccount,
      transaction,
      marginalFee,
      unclassified,
    );
    throw fundedWithV7 ? new ZcashV7FundsNotSpendable() : error;
  }
}

async function canBuild(
  logger: Logger,
  walletAccount: WalletAccount,
  transaction: Transaction,
  marginalFee: number,
  excluded: Outpoint[],
): Promise<boolean> {
  try {
    await buildFromClassified(logger, walletAccount, transaction, marginalFee, excluded);
    return true;
  } catch {
    return false;
  }
}

const outpointKey = ({ hash, outputIndex }: Outpoint) => `${hash}:${outputIndex}`;

function buildFromClassified(
  logger: Logger,
  walletAccount: WalletAccount,
  transaction: Transaction,
  marginalFee: number,
  excluded: Outpoint[],
): Promise<PricedBuild> {
  return buildAtZip317Rate(
    zcashSafeFeePerByte(walletAccount.xpub.crypto, walletAccount.xpub.derivationMode, marginalFee),
    marginalFee,
    feePerByte => buildAtRate(logger, walletAccount, transaction, feePerByte, excluded),
  );
}

/**
 * Builds the transaction the prepare step priced: the same inputs, fee, amount
 * and change, instead of wallet-btc's own selection. The device then signs what
 * the user reviewed. Refuses (rather than sign something else) when the build
 * cannot reproduce it. `marginalFee` is the ZIP-317 marginal fee the prepare
 * step priced at.
 */
export async function buildPreparedLegacyTransaction(
  logger: Logger,
  walletAccount: WalletAccount,
  account: ZcashAccount,
  transaction: Transaction,
  marginalFee: number,
): Promise<TransactionInfo> {
  const { zcashFee, recipient, amount } = transaction;
  if (!zcashFee) throw new ZcashPreparedBuildMismatch();
  const changeAmount = transaction.changeAmount ?? new BigNumber(0);

  // The inputs are read from the account as it is now, and a sync may have
  // changed them since the review. Re-price them: a different input count calls
  // for a different ZIP-317 fee, and a different total for a different change.
  const utxos = resolveTransparentUtxos(account, transaction);
  const repriced = selectTransparentInputs(
    utxos.map(utxo => utxo.value),
    amount,
    !!transaction.useAllAmount,
    transaction.transferType,
    marginalFee,
  );
  if (
    !repriced?.fee.eq(zcashFee) ||
    !repriced.totalInput.minus(amount).minus(zcashFee).eq(changeAmount)
  ) {
    throw new ZcashPreparedBuildMismatch();
  }

  const outpoints = utxos.map(utxo => ({
    hash: utxo.hash,
    outputIndex: utxo.outputIndex,
  }));
  const { crypto, derivationMode } = walletAccount.xpub;
  // The strategy ignores the rate; the type still asks for one.
  const feePerByte = zcashSafeFeePerByte(crypto, derivationMode, marginalFee).toNumber();

  const txInfo = await walletAccount.xpub.buildTx(logger, {
    destAddress: recipient,
    amount,
    feePerByte,
    changeAddress: await walletAccount.xpub.getNewAddress(1, 1),
    utxoPickingStrategy: new FixedSelection(
      crypto,
      derivationMode,
      outpoints,
      zcashFee,
      changeAmount.gt(0),
    ),
    sequence: SEQUENCE_FINAL,
  });

  // wallet-btc folds a below-dust change into the fee, where the reviewed
  // selection kept it as change: the fee on screen would not be the one signed.
  const sum = (isChange: boolean) =>
    txInfo.outputs
      .filter(output => !!output.isChange === isChange)
      .reduce((total, output) => total.plus(output.value), new BigNumber(0));
  if (
    !new BigNumber(txInfo.fee).eq(zcashFee) ||
    !sum(false).eq(amount) ||
    !sum(true).eq(changeAmount)
  ) {
    throw new ZcashPreparedBuildMismatch();
  }
  return txInfo;
}
