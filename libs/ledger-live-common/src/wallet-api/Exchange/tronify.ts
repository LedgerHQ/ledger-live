import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import type { Account, AccountLike, TokenAccount } from "@ledgerhq/types-live";
import { createAccountNotFound, ServerError } from "@ledgerhq/wallet-api-core";
import {
  TRONIFY_CREATE_RENT_RECORD_METHOD,
  TRONIFY_GET_QUOTE_METHOD,
  TRONIFY_IS_ENERGY_DELIVERED_METHOD,
  TRONIFY_UPLOAD_HASH_METHOD,
  type CreateTronifyRentRecordParams,
  type CreateTronifyRentRecordResult,
  type GetTronifyQuoteParams,
  type GetTronifyQuoteResult,
  type IsTronifyEnergyDeliveredParams,
  type IsTronifyEnergyDeliveredResult,
  type UploadTronifyHashParams,
  type UploadTronifyHashResult,
} from "@ledgerhq/wallet-api-exchange-module";
import { customWrapper } from "@ledgerhq/wallet-api-server";
import { buildGenericTransactionIntent } from "../../bridge/generic-coin-framework/buildIntent";
import {
  getSponsoredCoinApi,
  type RentDeliveryTerms,
  type SponsoredCoinApi,
  type SponsoredFeeAsset,
} from "../../bridge/generic-coin-framework/sponsored";
import {
  PAYMENT_EXPIRY_MARGIN_MS,
  areRentsLoaded,
  dropRent,
  getLatestRentTxId,
  getRentHold,
  holdRent,
  isRentingBlocked,
  markRentSubmitted,
  readRent,
  refreshRentHold,
  saveHeldRents,
} from "../../bridge/generic-coin-framework/sponsoredRents";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import { failureCategory } from "../../flows/send/sponsored/failureCategory";
import { genericValidateAddress } from "../../bridge/generic-coin-framework/validateAddress";
import { getAccountIdFromWalletAccountId } from "../converters";
import type { GetFeatureFn } from "../FeatureFlags/resolver";
import {
  createAccounIdNotFound,
  createTronifyBlocked,
  createTronifyDisabled,
  createTronifyInsufficientBalance,
  createTronifyOrderFailed,
  createTronifyOrderNotFound,
  createTronifyPriceAboveApproved,
  createTronifyQuoteFailed,
  createTronifyRentPending,
  createTronifyUnavailable,
  createTronifyUnsupportedAccount,
  createTronifyUnsupportedTransfer,
  createTronifyUploadFailed,
  createWrongTronifyParams,
  ExchangeError,
  type ExchangeErrorData,
} from "./error";

type TronifyDeps = {
  accounts: AccountLike[];
  getFeature?: GetFeatureFn;
};

const SEAM_KIND = "local";

const POSITIVE_INTEGER = /^[1-9]\d*$/;

type TronSender = { payer: Account; tokenAccount: TokenAccount };

/** The TRC-20 token account that sends, and the TRON account behind it that holds the energy. */
function resolveTronSender(fromAccountId: string, accounts: AccountLike[]): TronSender {
  const accountId = getAccountIdFromWalletAccountId(fromAccountId);
  if (!accountId) throw new ExchangeError(createAccounIdNotFound(fromAccountId));

  const account = accounts.find(acc => acc.id === accountId);
  if (!account) throw new ServerError(createAccountNotFound(fromAccountId));

  // Only a TRC-20 transfer consumes energy, so a native TRX or TRC-10 account has nothing to rent.
  // The parent is looked up directly: `getParentAccount` throws an untyped error when it is missing.
  const parent =
    account.type === "TokenAccount"
      ? accounts.find(
          (acc): acc is Account => acc.type === "Account" && acc.id === account.parentId,
        )
      : undefined;
  if (
    account.type !== "TokenAccount" ||
    account.token.tokenType !== "trc20" ||
    parent?.currency.family !== "tron"
  ) {
    throw new ExchangeError(createTronifyUnsupportedAccount(fromAccountId));
  }
  return { payer: parent, tokenAccount: account };
}

function assertTronifyEnabled(getFeature: GetFeatureFn | undefined): void {
  if (getFeature?.("gasSponsorship")?.enabled !== true) {
    throw new ExchangeError(createTronifyDisabled());
  }
}

async function loadTronifySeam(payer: Account): Promise<SponsoredCoinApi> {
  const seam = await getSponsoredCoinApi(payer.currency.id, SEAM_KIND).catch(() => {
    throw new ExchangeError(createTronifyUnavailable());
  });
  if (!seam) throw new ExchangeError(createTronifyUnavailable());
  return seam;
}

/** Fail closed: any answer but "allowed" refuses. The provider's reply, a country included, is never kept. */
async function assertTronifyEligible(seam: SponsoredCoinApi): Promise<void> {
  try {
    if ((await seam.checkEligibility()) === "allowed") return;
  } catch (error) {
    // No provider settings is the integration missing, not the user blocked: Swap tells them apart.
    if (error instanceof Error && error.name === "EnergyRentProviderNotConfigured") {
      throw new ExchangeError(createTronifyUnavailable());
    }
    // An outage must not look like a block in the logs.
    log("tronify", "eligibility check failed", {
      provider: seam.providerName,
      ...failureCategory(error),
    });
  }
  throw new ExchangeError(createTronifyBlocked());
}

function isTransferParams(
  params: GetTronifyQuoteParams | undefined,
): params is GetTronifyQuoteParams {
  return (
    !!params &&
    typeof params.fromAccountId === "string" &&
    typeof params.recipient === "string" &&
    params.recipient !== "" &&
    typeof params.amount === "string" &&
    POSITIVE_INTEGER.test(params.amount)
  );
}

/** The TRC-20 send intent the Send flow would build for the same transfer. */
async function buildTransferIntent(
  { payer, tokenAccount }: TronSender,
  { recipient, amount }: GetTronifyQuoteParams,
): Promise<unknown> {
  // Checked locally: an invalid address otherwise surfaces as an opaque decode error mid-estimate.
  const isValid = await genericValidateAddress(payer.currency.id, SEAM_KIND)(recipient, {});
  if (!isValid) throw new ExchangeError(createWrongTronifyParams({ recipient }));

  const transaction: GenericTransaction = {
    family: payer.currency.family,
    recipient,
    amount: new BigNumber(amount),
    useAllAmount: false,
    subAccountId: tokenAccount.id,
  };
  return buildGenericTransactionIntent(payer.currency.family, SEAM_KIND, payer, transaction);
}

/** Every Tronify failure gets a code the live app can fall back on: no silent fallback (ADR-050). */
function toTronifyError(
  error: unknown,
  createOtherFailure: (reason: string) => ExchangeErrorData,
): ExchangeError {
  if (error instanceof ExchangeError) return error;
  const name = error instanceof Error ? error.name : undefined;
  const reason = error instanceof Error ? error.message : String(error);
  switch (name) {
    case "EnergyRentUnsupportedIntent":
      return new ExchangeError(createTronifyUnsupportedTransfer(reason));
    case "EnergyRentProviderNotConfigured":
      return new ExchangeError(createTronifyUnavailable());
    default:
      return new ExchangeError(createOtherFailure(reason));
  }
}

const toQuoteError = (error: unknown) => toTronifyError(error, createTronifyQuoteFailed);

function toWireFeeAsset({ unit, ...asset }: SponsoredFeeAsset): GetTronifyQuoteResult["feeAsset"] {
  return {
    type: asset.type,
    ...("assetReference" in asset && asset.assetReference
      ? { assetReference: asset.assetReference }
      : {}),
    unit: { name: unit.name, code: unit.code, magnitude: unit.magnitude },
  };
}

/**
 * `custom.exchange.tronify.getQuote`: the Tronify rent for a TRC-20 transfer, next to the TRX burn
 * it replaces. No order is created.
 */
export async function getTronifyQuote(
  params: GetTronifyQuoteParams | undefined,
  { accounts, getFeature }: TronifyDeps,
): Promise<GetTronifyQuoteResult> {
  if (!isTransferParams(params)) throw new ExchangeError(createWrongTronifyParams(params));
  assertTronifyEnabled(getFeature);

  const sender = resolveTronSender(params.fromAccountId, accounts);
  const seam = await loadTronifySeam(sender.payer);
  await assertTronifyEligible(seam);
  const intent = await buildTransferIntent(sender, params);

  const quote = await seam.estimateSponsoredFeeQuote(intent, seam.feeOptionId).catch(error => {
    throw toQuoteError(error);
  });
  return {
    feeAsset: toWireFeeAsset(quote.feeAsset),
    value: quote.value.toString(),
    originalValue: quote.originalValue.toString(),
  };
}

export type TronifyRentOrder = {
  orderId: string;
  /** The TRON account: energy and pending rents are per TRON account, not per token. */
  mainAccountId: string;
  payerAddress: string;
  receiverAddress: string;
  transaction: unknown;
  paymentTxId: string;
  delivery: RentDeliveryTerms;
  signableUntilMs: number;
  /** The payment of the account's newest rent when this order was requested. */
  rentBeforeOrder: string | null;
};

// Module-level: the apps re-create `handlers()` in a `useMemo`, and an order must outlive that.
const rentOrders = new Map<string, TronifyRentOrder>();

function pruneUnsignableRentOrders(now: number): void {
  for (const [orderId, order] of rentOrders) {
    if (order.signableUntilMs <= now) rentOrders.delete(orderId);
  }
}

/** The order `createRentRecord` kept under `orderId`, while its payment can still be signed. */
export function getTronifyRentOrder(orderId: string): TronifyRentOrder | undefined {
  pruneUnsignableRentOrders(Date.now());
  return rentOrders.get(orderId);
}

const latestRentRequestByAccount = new Map<string, object>();

function startRentRequest(mainAccountId: string): () => boolean {
  const request = {};
  latestRentRequestByAccount.set(mainAccountId, request);
  return () => latestRentRequestByAccount.get(mainAccountId) === request;
}

/** No rent may be paid for an order requested before another one: that one's energy would pass for
 * the order's. */
function assertNoRentSince(mainAccountId: string, rentBeforeOrder: string | null): void {
  if (isRentingBlocked(mainAccountId)) throw new ExchangeError(createTronifyRentPending());
  if (getLatestRentTxId(mainAccountId) !== rentBeforeOrder) {
    throw new ExchangeError(createTronifyOrderFailed("another rent was paid since this order"));
  }
}

const replacedRentOrder = () =>
  new ExchangeError(createTronifyOrderFailed("a newer rent order replaced this one"));

function keepRentOrder(order: TronifyRentOrder): void {
  pruneUnsignableRentOrders(Date.now());
  for (const [orderId, kept] of rentOrders) {
    if (kept.mainAccountId === order.mainAccountId) rentOrders.delete(orderId);
  }
  rentOrders.set(order.orderId, order);
}

function isRentRecordParams(
  params: CreateTronifyRentRecordParams | undefined,
): params is CreateTronifyRentRecordParams {
  return (
    isTransferParams(params) &&
    typeof params.approvedFee === "string" &&
    POSITIVE_INTEGER.test(params.approvedFee)
  );
}

async function orderRentPayment(
  seam: SponsoredCoinApi,
  sender: TronSender,
  params: CreateTronifyRentRecordParams,
  isLatestRentRequest: () => boolean,
) {
  const intent = await buildTransferIntent(sender, params);
  // Same gate as the Send flow: the rent request alone would rent for any TRC-20 transfer, even one
  // the account has the energy for. It also hides provider failures, so its reason stays neutral.
  const options = await seam.listFeeOptions(intent);
  if (!options.some(option => option.id === seam.feeOptionId)) {
    throw new ExchangeError(createTronifyUnsupportedTransfer("no Tronify fee option"));
  }
  const request = await seam.buildEnergyRentRequest(
    intent,
    BigInt(params.approvedFee),
    seam.feeOptionId,
  );
  if (!isLatestRentRequest()) throw replacedRentOrder();
  const order = await seam.craftEnergyRentTransaction(request, seam.feeOptionId);
  const signableUntilMs = order.delivery.paymentExpiresAt - PAYMENT_EXPIRY_MARGIN_MS;
  if (!Number.isFinite(signableUntilMs) || signableUntilMs <= Date.now()) {
    throw new Error("the rent payment expires before it can be signed");
  }
  const { toSign, paymentTxId } = seam.getEnergyRentSignaturePayload(order.transaction);
  return { request, order, toSign, paymentTxId, signableUntilMs };
}

/** Nothing watches the hold here as the Send flow does, so it's checked before it refuses a rent. */
async function refreshHold(seam: SponsoredCoinApi, payer: Account): Promise<void> {
  try {
    await refreshRentHold(seam, payer.id);
  } catch (error) {
    log("tronify", "rent hold check failed", { error });
  }
}

function toRentOrderError(seam: SponsoredCoinApi, error: unknown): ExchangeError {
  if (error instanceof ExchangeError) return error;
  const rejection = seam.classifyRentOrderError(error);
  if (rejection?.reason === "insufficientBalance") {
    return new ExchangeError(createTronifyInsufficientBalance());
  }
  if (rejection?.reason === "priceAboveApproved") {
    return new ExchangeError(createTronifyPriceAboveApproved(rejection.offered.amount.toString()));
  }
  return toTronifyError(error, createTronifyOrderFailed);
}

/**
 * `custom.exchange.tronify.createRentRecord`: creates the Tronify order for a TRC-20 transfer and
 * returns its unsigned rent payment. A new order replaces the account's previous one.
 */
export async function createTronifyRentRecord(
  params: CreateTronifyRentRecordParams | undefined,
  { accounts, getFeature }: TronifyDeps,
): Promise<CreateTronifyRentRecordResult> {
  if (!isRentRecordParams(params)) throw new ExchangeError(createWrongTronifyParams(params));
  assertTronifyEnabled(getFeature);

  const sender = resolveTronSender(params.fromAccountId, accounts);
  // On arrival, before any await, so the newest call wins whatever order the checks finish in.
  const isLatestRentRequest = startRentRequest(sender.payer.id);
  const seam = await loadTronifySeam(sender.payer);
  // Before the pending check, so a blocked user hears TRONIFY_BLOCKED even with a rent pending.
  await assertTronifyEligible(seam);
  await refreshHold(seam, sender.payer);
  // An earlier rent isn't settled on-chain: a second one could pay for the same energy.
  if (isRentingBlocked(sender.payer.id)) throw new ExchangeError(createTronifyRentPending());
  const rentBeforeOrder = getLatestRentTxId(sender.payer.id);

  const { request, order, toSign, paymentTxId, signableUntilMs } = await orderRentPayment(
    seam,
    sender,
    params,
    isLatestRentRequest,
  ).catch(error => {
    throw toRentOrderError(seam, error);
  });
  if (!isLatestRentRequest()) throw replacedRentOrder();
  assertNoRentSince(sender.payer.id, rentBeforeOrder);

  keepRentOrder({
    orderId: order.orderId,
    mainAccountId: sender.payer.id,
    payerAddress: request.payerAddress,
    receiverAddress: request.receiverAddress,
    transaction: order.transaction,
    paymentTxId,
    delivery: order.delivery,
    signableUntilMs,
    rentBeforeOrder,
  });

  return {
    orderId: order.orderId,
    rawTransaction: toSign,
    paymentTxId,
    payCoinCode: order.payCoinCode,
    payCoinAmt: order.payCoinAmt,
    energyNeeded: request.energy.toString(),
  };
}

const HEX_BYTES = /^(?:[0-9a-fA-F]{2})+$/;

function isUploadParams(
  params: UploadTronifyHashParams | undefined,
): params is UploadTronifyHashParams {
  return (
    !!params &&
    typeof params.fromAccountId === "string" &&
    typeof params.orderId === "string" &&
    params.orderId !== "" &&
    typeof params.signedTransactionHex === "string" &&
    HEX_BYTES.test(params.signedTransactionHex)
  );
}

/**
 * `custom.exchange.tronify.uploadHash`: sends the signed rent payment of an order `createRentRecord`
 * kept to Tronify, which broadcasts it. Each order is submitted at most once, even when the upload
 * fails: the payment may have reached the chain, so the live app checks `isEnergyDelivered`.
 */
export async function uploadTronifyHash(
  params: UploadTronifyHashParams | undefined,
  { accounts, getFeature }: TronifyDeps,
): Promise<UploadTronifyHashResult> {
  if (!isUploadParams(params)) throw new ExchangeError(createWrongTronifyParams(params));
  assertTronifyEnabled(getFeature);

  const { payer } = resolveTronSender(params.fromAccountId, accounts);
  const seam = await loadTronifySeam(payer);
  await refreshHold(seam, payer);

  // No await from here to the hold: a concurrent upload of the same order finds it gone.
  const order = getTronifyRentOrder(params.orderId);
  if (!order) throw new ExchangeError(createTronifyOrderNotFound(params.orderId));
  if (order.mainAccountId !== payer.id) {
    throw new ExchangeError(
      createWrongTronifyParams({ fromAccountId: params.fromAccountId, orderId: params.orderId }),
    );
  }
  assertNoRentSince(payer.id, order.rentBeforeOrder);

  let signedTransaction: unknown;
  try {
    // Rejects a signature over any other bytes than the order's payment.
    signedTransaction = seam.buildSignedEnergyRentTransaction(
      order.transaction,
      params.signedTransactionHex,
    );
  } catch {
    throw new ExchangeError(
      createWrongTronifyParams({
        orderId: params.orderId,
        reason: "the signature is not over the order's payment",
      }),
    );
  }

  rentOrders.delete(order.orderId);
  const { mainAccountId, orderId, payerAddress, receiverAddress, paymentTxId } = order;
  // Held before the submit, as the Send flow does, so neither flow pays for this energy again.
  holdRent({
    mainAccountId,
    rent: { orderId, payerAddress, receiverAddress, paymentTxId, terms: order.delivery },
    transfer: null,
  });
  try {
    // On disk before the submit: a restart must still find the hold.
    await saveHeldRents();
    // No await from here to the submit.
    if (Date.now() >= order.signableUntilMs) throw new Error("the rent payment expired");
  } catch (error) {
    dropRent(paymentTxId);
    throw toTronifyError(error, reason =>
      createTronifyOrderFailed(`the rent payment wasn't sent: ${reason}`),
    );
  }

  await seam
    .submitEnergyRentPayment({ orderId, signedTransaction })
    .catch(error => {
      // The payment may have landed anyway, so the hold stays until the chain settles it.
      throw toTronifyError(error, createTronifyUploadFailed);
    })
    .finally(() => markRentSubmitted(paymentTxId));
  return { paymentTxId };
}

/**
 * `custom.exchange.tronify.isEnergyDelivered`: one on-chain read of the payer's available energy
 * against `energyNeeded`, and of the delivery itself while a rent is held: energy from any other
 * order isn't it. It answers "has the energy arrived", not "will the swap validate".
 */
export async function isTronifyEnergyDelivered(
  params: IsTronifyEnergyDeliveredParams | undefined,
  { accounts, getFeature }: TronifyDeps,
): Promise<IsTronifyEnergyDeliveredResult> {
  if (
    !params ||
    typeof params.fromAccountId !== "string" ||
    typeof params.energyNeeded !== "string" ||
    !POSITIVE_INTEGER.test(params.energyNeeded)
  ) {
    throw new ExchangeError(createWrongTronifyParams(params));
  }
  assertTronifyEnabled(getFeature);

  const { payer } = resolveTronSender(params.fromAccountId, accounts);
  const seam = await loadTronifySeam(payer);
  if (!areRentsLoaded()) return { delivered: false };

  const energyNeeded = BigInt(params.energyNeeded);
  const paidBefore = getLatestRentTxId(payer.id);
  const held = getRentHold(payer.id);
  const heldArrived = !held || (await readRent(seam, held.rent.paymentTxId)).delivered;
  const delivered =
    heldArrived &&
    (await seam.isEnergyDelivered({ receiverAddress: payer.freshAddress, energyNeeded }));
  // A rent paid meanwhile wasn't checked, even if it's settled by now.
  return { delivered: delivered && getLatestRentTxId(payer.id) === paidBefore };
}

export const tronifyHandlers = (deps: TronifyDeps) =>
  ({
    [TRONIFY_GET_QUOTE_METHOD]: customWrapper<GetTronifyQuoteParams, GetTronifyQuoteResult>(
      params => getTronifyQuote(params, deps),
    ),
    [TRONIFY_CREATE_RENT_RECORD_METHOD]: customWrapper<
      CreateTronifyRentRecordParams,
      CreateTronifyRentRecordResult
    >(params => createTronifyRentRecord(params, deps)),
    [TRONIFY_UPLOAD_HASH_METHOD]: customWrapper<UploadTronifyHashParams, UploadTronifyHashResult>(
      params => uploadTronifyHash(params, deps),
    ),
    [TRONIFY_IS_ENERGY_DELIVERED_METHOD]: customWrapper<
      IsTronifyEnergyDeliveredParams,
      IsTronifyEnergyDeliveredResult
    >(params => isTronifyEnergyDelivered(params, deps)),
  }) as const;
