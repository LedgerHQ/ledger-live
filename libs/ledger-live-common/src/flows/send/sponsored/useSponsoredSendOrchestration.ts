import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import type { Account, AccountId, Operation, SignedOperation } from "@ledgerhq/types-live";
import { getSponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import type {
  EnergyRentOrder,
  EnergyRentRequest,
  RentNetworkFees,
  RentOrderRejection,
  RentPayment,
  SponsoredCoinApi,
  SponsoredFeeAsset,
  SponsoredTransferBlock,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  PAYMENT_EXPIRY_MARGIN_MS,
  getRent,
  getRentHold,
  whenRentsRestored,
  dropRent,
  holdRent,
  markRentSubmitted,
  refreshRentHold,
  settleRent,
  type RentedTransfer,
  type SignedTransfer,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import { SponsoredTransferBlockedError } from "../../../bridge/generic-coin-framework/sponsoredTransfer";
import { sameAsset, sameTransfer, sponsoredTransferOf } from "./approvedOffer";
import {
  awaitRentedTransfer,
  NOTHING_SEEN,
  type RentSeenEarlier,
  type RentedTransferWait,
} from "./awaitRentedTransfer";
import {
  SponsoredAmountShortfallError,
  SponsoredDeliveryTimeoutError,
  SponsoredFeeNotApprovedError,
  SponsoredPayAssetMismatchError,
  SponsoredPaymentExpiredError,
  SponsoredPaymentFailedError,
  SponsoredPaymentNeverLandedError,
  SponsoredPaymentUnconfirmedError,
  SponsoredRentNotReservedError,
  SponsoredRentPendingError,
  SponsoredRentShortfallError,
  SponsoredSendClosedError,
  SponsoredSendUnavailableError,
  SponsoredTransferChangedError,
} from "./errors";
import type { SponsoredShortfall } from "./offerAffordability";
import { sendSponsoredTransfer, type Broadcast } from "./sendSponsoredTransfer";
import { SPONSORED_FAILURE_KIND, SPONSORED_PHASE } from "./types";
import type {
  ApprovedSponsoredOffer,
  SponsoredFailureKind,
  SponsoredState,
  SponsoredTransfer,
} from "./types";

const LOG_TYPE = "sponsored-send";

export type RentReservation = Readonly<{
  paymentTxId: string;
  payerAddress: string;
  rentPayment: RentPayment;
  /** What the payment burns on top of the rent, in native base units. */
  networkFee: bigint;
  reservationSequence: string;
}>;

export type UseSponsoredSendOrchestrationParams = Readonly<{
  network: string; // parent-chain currency id — NOT a token id
  kind: string;
  intent: SponsoredTransfer | null;
  /** Held from a payment's submit until it's settled on-chain: no order or payment is made while
   * another one holds it. */
  mainAccountId: AccountId | null;
  /** The live account, whose pending operations count against the transfer. */
  getMainAccount: () => Account | null;
  /** What paying this rent now would lack, net of pending sends: the chain doesn't show those, so
   * the coin's own balance check misses them. */
  getRentShortfall: (rent: RentPayment, networkFees: RentNetworkFees) => SponsoredShortfall | null;
  /** Whether the sent token covers this amount now, net of pending sends. */
  isAmountCovered: (amount: bigint) => boolean;
  /** Locks the rent on the account that pays it. Called right before the payment is submitted: a
   * throw keeps it from being sent. */
  reserveRentPayment: (reservation: RentReservation) => void;
  filePendingOperation: (operation: Operation) => void;
  /** Drops the pending operations of a transaction that failed for good. */
  releasePendingOperation: (txId: string) => void;
}>;

export type SponsoredSendActions = Readonly<{
  /** Keeps the offer approved at the press on Review: its quote may expire before the first craft. */
  approveOffer: (offer: ApprovedSponsoredOffer) => void;
  /** `approvedOffer` is the sponsored option approved on Review. A cycle's first craft binds it and
   * its retries reuse it; null with nothing bound fails the craft. */
  craftRent: (approvedOffer: ApprovedSponsoredOffer | null) => Promise<void>;
  // Callbacks pass the paymentTxId captured when their device step started; a stale cycle's is dropped.
  startRentPayment: (combinedSignature: string, signedPaymentTxId: string | null) => Promise<void>;
  /** Broadcasts the rent's signed transfer, or settles the one sent before. */
  sendTransfer: (
    signedOperation: SignedOperation,
    signedPaymentTxId: string | null,
    broadcast: Broadcast,
  ) => Promise<Operation>;
  onTransferSuccess: (signedPaymentTxId: string | null) => void;
  onTransferError: (error: Error, signedPaymentTxId: string | null) => void;
  /** Orders again only when nothing was sent: else it checks the same order or transfer. After a
   * price rise it accepts the offered price and binds the next order to it. A payment that failed
   * on-chain resets the flow: its approval is spent. */
  retry: () => void;
  reset: () => void;
}>;

const initialState: SponsoredState = {
  phase: SPONSORED_PHASE.IDLE,
  order: null,
  toSign: null,
  rentPayment: null,
  payerAddress: null,
  receiverAddress: null,
  energyNeeded: null,
  energyOrdered: null,
  paymentTxId: null,
  energyDelivered: false,
  failureKind: null,
  failureError: null,
  rentOrderRejection: null,
  rentClosed: false,
  transferBlock: null,
  unresolvedTransfer: null,
  reviewedOffer: null,
  boundOffer: null,
};

type Action =
  | { type: "APPROVE"; offer: ApprovedSponsoredOffer }
  | { type: "BIND"; offer: ApprovedSponsoredOffer }
  | {
      type: "CRAFT_SUCCESS";
      order: EnergyRentOrder;
      toSign: string;
      paymentTxId: string;
      rentPayment: RentPayment;
      payerAddress: string;
      receiverAddress: string;
      energyNeeded: bigint;
      energyOrdered: bigint;
    }
  | { type: "CRAFT_FAILURE"; error: Error; rejection: RentOrderRejection | null }
  | { type: "SUBMIT_FAILURE"; error: Error }
  | { type: "POLLING_START" }
  | { type: "POLLING_SUCCESS" }
  | { type: "POLLING_FAILURE"; failure: PollingFailure }
  | { type: "TRANSFER_SUCCESS"; signedPaymentTxId: string | null }
  | {
      type: "TRANSFER_FAILURE";
      error: Error;
      signedPaymentTxId: string | null;
      unresolvedTransfer: SignedTransfer | null;
    }
  | { type: "RENT_CLOSED" }
  | { type: "RETRY" }
  | { type: "RESET" };

type PollingFailure = Readonly<{
  kind: SponsoredFailureKind;
  error: Error;
  block?: SponsoredTransferBlock;
}>;

function isCurrentCycle(state: SponsoredState, signedPaymentTxId: string | null): boolean {
  return signedPaymentTxId !== null && signedPaymentTxId === state.paymentTxId;
}

function blockOf(error: Error): SponsoredTransferBlock | null {
  return error instanceof SponsoredTransferBlockedError ? error.reason : null;
}

function transferFailureKind(
  error: Error,
  unresolvedTransfer: SignedTransfer | null,
): SponsoredFailureKind {
  if (unresolvedTransfer) return SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED;
  return blockOf(error) === null
    ? SPONSORED_FAILURE_KIND.TRANSFER
    : SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED;
}

function pollingFailureOf(
  wait: Exclude<RentedTransferWait, { status: "ready" }>,
  uploadError: Error | null,
): PollingFailure {
  switch (wait.status) {
    case "blocked":
      return {
        kind: SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
        error: new SponsoredTransferBlockedError(wait.reason),
        block: wait.reason,
      };
    case "paymentFailed":
      return {
        kind: SPONSORED_FAILURE_KIND.PAYMENT_FAILED,
        error: new SponsoredPaymentFailedError(),
      };
    case "undelivered":
      return {
        kind: SPONSORED_FAILURE_KIND.DELIVERY_FAILED,
        error: new SponsoredDeliveryTimeoutError(),
      };
    default:
      return {
        kind: SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED,
        error: uploadError ?? new SponsoredPaymentUnconfirmedError(),
      };
  }
}

// A higher price in another asset than the approved one can't be accepted as is.
const showableRejection = (
  rejection: RentOrderRejection | null,
  approvedAsset: SponsoredFeeAsset | null,
): RentOrderRejection | null => {
  if (rejection?.reason !== "priceAboveApproved") return rejection;
  const { asset } = rejection.offered;
  return asset.unit && approvedAsset && sameAsset(asset, approvedAsset) ? rejection : null;
};

const rejectionOfShortfall = (error: unknown): RentOrderRejection | null =>
  error instanceof SponsoredRentShortfallError || error instanceof SponsoredAmountShortfallError
    ? { reason: "insufficientBalance" }
    : null;

/** The approval a cycle's crafts are bound to. `ceiling` is the first request's cost ceiling: the
 * provider's price margin is read again on every build, and must not loosen what was approved. */
type RentBinding = Readonly<{
  generation: number;
  offer: ApprovedSponsoredOffer;
  ceiling: Readonly<{ amount: string; code: string | undefined }> | null;
}>;

function underCeiling(
  request: EnergyRentRequest,
  ceiling: NonNullable<RentBinding["ceiling"]>,
): EnergyRentRequest {
  if (request.maxPayCoinCode !== undefined && request.maxPayCoinCode !== ceiling.code) {
    throw new SponsoredPayAssetMismatchError();
  }
  const stricter =
    request.maxPayCoinAmt !== undefined &&
    new BigNumber(request.maxPayCoinAmt).lte(new BigNumber(ceiling.amount));
  return stricter
    ? request
    : { ...request, maxPayCoinAmt: ceiling.amount, maxPayCoinCode: ceiling.code };
}

function reducer(state: SponsoredState, action: Action): SponsoredState {
  switch (action.type) {
    case "APPROVE":
      return { ...state, reviewedOffer: action.offer };
    case "BIND":
      return { ...state, boundOffer: action.offer };
    case "CRAFT_SUCCESS":
      return {
        ...state,
        phase: SPONSORED_PHASE.RENT_SIGNING,
        order: action.order,
        toSign: action.toSign,
        rentPayment: action.rentPayment,
        payerAddress: action.payerAddress,
        receiverAddress: action.receiverAddress,
        energyNeeded: action.energyNeeded,
        energyOrdered: action.energyOrdered,
        paymentTxId: action.paymentTxId,
        failureKind: null,
        failureError: null,
        rentOrderRejection: null,
      };
    case "CRAFT_FAILURE":
      return {
        ...state,
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
        failureError: action.error,
        rentOrderRejection: action.rejection,
      };
    case "SUBMIT_FAILURE":
      return {
        ...state,
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
        failureError: action.error,
        rentOrderRejection: rejectionOfShortfall(action.error),
      };
    case "POLLING_START":
      return {
        ...state,
        phase: SPONSORED_PHASE.POLLING,
        failureKind: null,
        failureError: null,
        rentClosed: false,
        transferBlock: null,
      };
    case "POLLING_SUCCESS":
      return { ...state, phase: SPONSORED_PHASE.TRANSFER, energyDelivered: true };
    case "POLLING_FAILURE": {
      const { kind, error, block } = action.failure;
      return {
        ...state,
        phase: SPONSORED_PHASE.FAILED,
        energyDelivered: state.energyDelivered || block !== undefined,
        failureKind: kind,
        failureError: error,
        transferBlock: block ?? null,
      };
    }
    case "RENT_CLOSED":
      return { ...state, rentClosed: true };
    case "TRANSFER_SUCCESS":
      if (state.phase !== SPONSORED_PHASE.TRANSFER) return state;
      if (!isCurrentCycle(state, action.signedPaymentTxId)) return state;
      return {
        ...state,
        phase: SPONSORED_PHASE.DONE,
        unresolvedTransfer: null,
      };
    case "TRANSFER_FAILURE":
      if (state.phase !== SPONSORED_PHASE.TRANSFER) return state;
      if (!isCurrentCycle(state, action.signedPaymentTxId)) return state;
      return {
        ...state,
        phase: SPONSORED_PHASE.FAILED,
        failureKind: transferFailureKind(action.error, action.unresolvedTransfer),
        failureError: action.error,
        transferBlock: blockOf(action.error),
        unresolvedTransfer: action.unresolvedTransfer,
      };
    case "RETRY": {
      switch (state.failureKind) {
        case SPONSORED_FAILURE_KIND.RENT_PAYMENT:
          return {
            ...state,
            phase: SPONSORED_PHASE.RENT_SIGNING,
            order: null,
            toSign: null,
            rentPayment: null,
            payerAddress: null,
            receiverAddress: null,
            energyNeeded: null,
            energyOrdered: null,
            paymentTxId: null,
            failureKind: null,
            failureError: null,
            rentOrderRejection: null,
          };
        case SPONSORED_FAILURE_KIND.TRANSFER:
        case SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED:
          return {
            ...state,
            phase: SPONSORED_PHASE.TRANSFER,
            failureKind: null,
            failureError: null,
            transferBlock: null,
          };
        default:
          return state;
      }
    }
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

/** What the paid rent's transfer is checked against before it's signed. */
function rentedTransferOf(
  offer: ApprovedSponsoredOffer,
  order: EnergyRentOrder,
  rentPayment: RentPayment,
): RentedTransfer {
  const { sender, recipient, asset, amount } = offer.transfer;
  const tokenAddress = "assetReference" in asset ? asset.assetReference : undefined;
  if (!tokenAddress) throw new SponsoredSendUnavailableError();
  return {
    sender,
    recipient,
    tokenAddress,
    amount,
    approval: {
      payCoin: order.delivery.payment.payCoin,
      rentApproved: offer.rent,
      rentPaid: rentPayment.amount,
      networkFees: offer.networkFees,
      topUp: offer.topUp,
    },
  };
}

/**
 * TRON Tronify sponsored send: pay TX-A (rent), await this very order's delivery, then the caller
 * signs TX-C.
 * The phases model this mechanism only (see SponsoredCoinApi).
 */
export function useSponsoredSendOrchestration(params: UseSponsoredSendOrchestrationParams): {
  state: SponsoredState;
  actions: SponsoredSendActions;
} {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Read by startRentPayment so a retained closure sees live state and can't re-broadcast TX-A.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Bumped by reset()/unmount; async results from an older generation are dropped.
  const generationRef = useRef(0);

  // A signature can land after the flow closed: its transfer must not go out then.
  const closedRef = useRef(false);

  // The generation that is paying or polling. TX-A is irreversible: never submit it twice at once.
  const inFlightRef = useRef<number | null>(null);

  // Only the latest craftRent may commit: overlapping calls share a generation.
  const craftSeqRef = useRef(0);

  // The live offers reload and can be withdrawn mid-cycle; a retry keeps the offer the user approved.
  const bindingRef = useRef<RentBinding | null>(null);

  const { mainAccountId } = params;
  const isRentHeld = useCallback(
    (): boolean => mainAccountId !== null && getRentHold(mainAccountId) !== null,
    [mainAccountId],
  );

  const seamCacheRef = useRef<{ key: string; promise: Promise<SponsoredCoinApi | null> } | null>(
    null,
  );
  const getSeam = useCallback((): Promise<SponsoredCoinApi | null> => {
    const key = `${params.network}|${params.kind}`;
    if (seamCacheRef.current?.key !== key) {
      // Drop a rejected entry so retry() can re-resolve.
      const promise = getSponsoredCoinApi(params.network, params.kind).catch(error => {
        if (seamCacheRef.current?.key === key) seamCacheRef.current = null;
        throw error;
      });
      seamCacheRef.current = { key, promise };
    }
    return seamCacheRef.current.promise;
  }, [params.network, params.kind]);

  const approveOffer = useCallback((offer: ApprovedSponsoredOffer) => {
    dispatch({ type: "APPROVE", offer });
  }, []);

  const bind = useCallback(
    (generation: number, approvedOffer: ApprovedSponsoredOffer | null): RentBinding => {
      const bound = bindingRef.current;
      if (bound?.generation === generation) return bound;
      if (!approvedOffer) throw new SponsoredFeeNotApprovedError();
      const binding = { generation, offer: approvedOffer, ceiling: null };
      bindingRef.current = binding;
      dispatch({ type: "BIND", offer: approvedOffer });
      return binding;
    },
    [],
  );

  // The first request built for an approval fixes its ceiling; later ones never exceed it.
  const boundRequest = useCallback(
    (binding: RentBinding, request: EnergyRentRequest): EnergyRentRequest => {
      if (binding.ceiling) return underCeiling(request, binding.ceiling);
      if (request.maxPayCoinAmt !== undefined && bindingRef.current === binding) {
        bindingRef.current = {
          ...binding,
          ceiling: { amount: request.maxPayCoinAmt, code: request.maxPayCoinCode },
        };
      }
      return request;
    },
    [],
  );

  const { getRentShortfall, isAmountCovered } = params;
  const assertCovered = useCallback(
    (rent: RentPayment, { networkFees, transfer }: ApprovedSponsoredOffer) => {
      const shortfall = getRentShortfall(rent, networkFees);
      if (shortfall) throw new SponsoredRentShortfallError(shortfall, rent);
      if (!isAmountCovered(transfer.amount)) throw new SponsoredAmountShortfallError();
    },
    [getRentShortfall, isAmountCovered],
  );

  const craftRent = useCallback(
    async (approvedOffer: ApprovedSponsoredOffer | null) => {
      const generation = generationRef.current;
      const craftSeq = ++craftSeqRef.current;
      const isStale = () =>
        generation !== generationRef.current || craftSeq !== craftSeqRef.current;
      let seam: SponsoredCoinApi | null = null;
      let approvedAsset: SponsoredFeeAsset | null = null;
      try {
        await whenRentsRestored();
        if (isRentHeld()) throw new SponsoredRentPendingError();
        const binding = bind(generation, approvedOffer);
        const { offer } = binding;
        approvedAsset = offer.asset;
        const intent = params.intent;
        if (!intent || !sameTransfer(sponsoredTransferOf(intent), offer.transfer)) {
          throw new SponsoredTransferChangedError();
        }
        seam = await getSeam();
        if (!seam) throw new SponsoredSendUnavailableError();
        // Before the order exists, then at its own price, which can be above the approved one.
        assertCovered({ asset: offer.asset, amount: offer.rent }, offer);
        const built = await seam.buildEnergyRentRequest(
          intent,
          offer.rent,
          offer.feeOptionId,
          offer.topUp.total,
        );
        if (isStale()) return;
        const request = boundRequest(binding, built);
        const order = await seam.craftEnergyRentTransaction(request, offer.feeOptionId);
        if (isStale()) return;
        if (!order || typeof order.transaction !== "object" || order.transaction === null) {
          throw new TypeError("Sponsored rent order is missing a signable transaction");
        }
        if (!Number.isFinite(order.paymentExpiresAt)) {
          throw new TypeError("Sponsored rent order is missing its payment expiry");
        }
        const rentPayment = seam.rentPayment(order, offer.feeOptionId);
        if (!sameAsset(rentPayment.asset, offer.asset)) throw new SponsoredPayAssetMismatchError();
        assertCovered(rentPayment, offer);
        const { toSign, paymentTxId } = seam.getEnergyRentSignaturePayload(order.transaction);
        dispatch({
          type: "CRAFT_SUCCESS",
          order,
          toSign,
          paymentTxId,
          rentPayment,
          payerAddress: request.payerAddress,
          receiverAddress: request.receiverAddress,
          energyNeeded: request.energy,
          energyOrdered: request.rentedEnergy,
        });
      } catch (error) {
        if (isStale()) return;
        log(LOG_TYPE, "rent order failed", { error });
        const rejection =
          rejectionOfShortfall(error) ?? seam?.classifyRentOrderError(error) ?? null;
        dispatch({
          type: "CRAFT_FAILURE",
          error: error as Error,
          rejection: showableRejection(rejection, approvedAsset),
        });
      }
    },
    [getSeam, params.intent, isRentHeld, bind, boundRequest, assertCovered],
  );

  const { getMainAccount, reserveRentPayment, filePendingOperation, releasePendingOperation } =
    params;

  /** Runs one payment or check at a time, and drops what it finds once the flow is reset. */
  const runExclusively = useCallback(
    async (run: (isStale: () => boolean) => Promise<void>): Promise<void> => {
      const generation = generationRef.current;
      if (inFlightRef.current === generation) return;
      inFlightRef.current = generation;
      try {
        await run(() => generation !== generationRef.current);
      } finally {
        if (inFlightRef.current === generation) inFlightRef.current = null;
      }
    },
    [],
  );

  const pollDelivery = useCallback(
    async (
      seam: SponsoredCoinApi,
      paymentTxId: string,
      uploadError: Error | null,
      isStale: () => boolean,
      earlier: RentSeenEarlier = NOTHING_SEEN,
    ) => {
      dispatch({ type: "POLLING_START" });
      const wait = await awaitRentedTransfer({
        seam,
        paymentTxId,
        getAccount: getMainAccount,
        uploadFailed: uploadError !== null,
        isStale,
        earlier,
      });
      if (!wait || isStale()) return null;
      if (wait.status === "ready") {
        dispatch({ type: "POLLING_SUCCESS" });
        return wait;
      }
      if (wait.status === "paymentFailed") {
        settleRent(paymentTxId);
        releasePendingOperation(paymentTxId);
      }
      dispatch({ type: "POLLING_FAILURE", failure: pollingFailureOf(wait, uploadError) });
      return wait;
    },
    [getMainAccount, releasePendingOperation],
  );

  const startRentPayment = useCallback(
    async (combinedSignature: string, signedPaymentTxId: string | null) => {
      const s = stateRef.current;
      const { order, paymentTxId } = s;
      // Only RENT_SIGNING may broadcast TX-A; the order outlives it.
      if (!order || !paymentTxId || s.phase !== SPONSORED_PHASE.RENT_SIGNING) return;
      if (!isCurrentCycle(s, signedPaymentTxId)) return;

      const holdAccount = (seam: SponsoredCoinApi) => {
        if (isRentHeld()) throw new SponsoredRentPendingError();
        const { payerAddress, receiverAddress, energyNeeded, rentPayment, boundOffer } = s;
        if (
          !mainAccountId ||
          !payerAddress ||
          !receiverAddress ||
          energyNeeded === null ||
          !rentPayment ||
          !boundOffer
        ) {
          throw new SponsoredRentNotReservedError();
        }
        // The balance can have changed while the device was signing.
        assertCovered(rentPayment, boundOffer);
        const transfer = rentedTransferOf(boundOffer, order, rentPayment);
        // The rent is locked first: if that throws, nothing is held and nothing is sent.
        reserveRentPayment({
          paymentTxId,
          payerAddress,
          rentPayment,
          networkFee: boundOffer.networkFees.rentPayment,
          reservationSequence: seam.reservationDedupKey(paymentTxId),
        });
        return holdRent({
          mainAccountId,
          rent: {
            orderId: order.orderId,
            payerAddress,
            receiverAddress,
            paymentTxId,
            terms: order.delivery,
          },
          energyNeeded,
          transfer,
        });
      };

      await runExclusively(async isStale => {
        let seam: SponsoredCoinApi | null;
        let signedTransaction: unknown;
        let held: Promise<void>;
        try {
          seam = await getSeam();
          await whenRentsRestored();
          // Checked before the irreversible submit, not after.
          if (isStale()) return;
          if (!seam) throw new SponsoredSendUnavailableError();
          // Signing can take long enough that the provider couldn't land the payment in time.
          if (Date.now() >= order.paymentExpiresAt - PAYMENT_EXPIRY_MARGIN_MS) {
            throw new SponsoredPaymentExpiredError();
          }
          signedTransaction = seam.buildSignedEnergyRentTransaction(
            order.transaction,
            combinedSignature,
          );
          // No await from the check to the hold, so no other Send can pay too.
          held = holdAccount(seam);
        } catch (error) {
          log(LOG_TYPE, "rent payment not sent", { error });
          if (!isStale()) dispatch({ type: "SUBMIT_FAILURE", error: error as Error });
          return;
        }

        // The hold must be saved before the payment, or a restart could lose it and pay again.
        try {
          await held;
          if (isStale()) throw new SponsoredSendClosedError();
          if (Date.now() >= order.paymentExpiresAt - PAYMENT_EXPIRY_MARGIN_MS) {
            throw new SponsoredPaymentExpiredError();
          }
        } catch (error) {
          log(LOG_TYPE, "rent payment not sent", { error });
          // Nothing was paid: the account may rent again, and its balance is free.
          dropRent(paymentTxId);
          releasePendingOperation(paymentTxId);
          if (!isStale()) dispatch({ type: "SUBMIT_FAILURE", error: error as Error });
          return;
        }

        let uploadError: Error | null = null;
        try {
          await seam.submitEnergyRentPayment({ orderId: order.orderId, signedTransaction });
        } catch (error) {
          // It may have reached the chain all the same: only the chain tells.
          log(LOG_TYPE, "rent payment submit failed", { error });
          uploadError = error as Error;
        }
        markRentSubmitted(paymentTxId);
        if (!isStale()) await pollDelivery(seam, paymentTxId, uploadError, isStale);
      });
    },
    [
      getSeam,
      isRentHeld,
      mainAccountId,
      assertCovered,
      reserveRentPayment,
      releasePendingOperation,
      runExclusively,
      pollDelivery,
    ],
  );

  const sendTransfer = useCallback(
    async (
      signedOperation: SignedOperation,
      signedPaymentTxId: string | null,
      broadcast: Broadcast,
    ) => {
      // A callback kept from a reset flow would take the new flow's generation: it sends only the
      // transfer of the rent the flow holds now.
      if (
        closedRef.current ||
        (signedPaymentTxId !== null && stateRef.current.paymentTxId !== signedPaymentTxId)
      ) {
        throw new SponsoredSendClosedError();
      }
      const generation = generationRef.current;
      const seam = await getSeam();
      const account = getMainAccount();
      if (!seam || !account || !signedPaymentTxId) throw new SponsoredSendUnavailableError();
      return sendSponsoredTransfer({
        seam,
        account,
        paymentTxId: signedPaymentTxId,
        signedOperation,
        broadcast,
        filePendingOperation,
        releasePendingOperation,
        isStale: () => generation !== generationRef.current,
      });
    },
    [getSeam, getMainAccount, filePendingOperation, releasePendingOperation],
  );

  const onTransferSuccess = useCallback((signedPaymentTxId: string | null) => {
    dispatch({ type: "TRANSFER_SUCCESS", signedPaymentTxId });
  }, []);

  const onTransferError = useCallback((error: Error, signedPaymentTxId: string | null) => {
    const rent = signedPaymentTxId === null ? null : getRent(signedPaymentTxId);
    dispatch({
      type: "TRANSFER_FAILURE",
      error,
      signedPaymentTxId,
      unresolvedTransfer: rent?.signedTransfer ?? null,
    });
  }, []);

  const reset = useCallback(() => {
    generationRef.current += 1;
    dispatch({ type: "RESET" });
  }, []);

  /** Asks whether the rent's order closed, then checks its delivery again from what was seen. */
  const checkRentAgain = useCallback(
    async (
      seam: SponsoredCoinApi,
      paymentTxId: string,
      mainAccountId: AccountId,
      isStale: () => boolean,
      before: Readonly<{
        failureKind: SponsoredFailureKind;
        transferBlock: SponsoredTransferBlock | null;
      }>,
    ) => {
      // Releases on the same answers as the idle check, and frees the balance as it does.
      // Another rent on the account leaves the delivery to answer.
      const refresh = await refreshRentHold(
        seam,
        mainAccountId,
        releasePendingOperation,
        paymentTxId,
      );
      if (isStale()) return;
      const seenPaid =
        before.failureKind !== SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED ||
        refresh?.payment?.status === "paid";
      const settlement = refresh?.settlement ?? null;
      if (settlement === "paymentFailed") {
        // Only a payment no read ever found was surely not charged: a failed one may cost a fee.
        const neverLanded = !seenPaid && refresh?.payment?.status === "unknown";
        const failure = neverLanded
          ? {
              kind: SPONSORED_FAILURE_KIND.PAYMENT_EXPIRED,
              error: new SponsoredPaymentNeverLandedError(),
            }
          : {
              kind: SPONSORED_FAILURE_KIND.PAYMENT_FAILED,
              error: new SponsoredPaymentFailedError(),
            };
        dispatch({ type: "POLLING_FAILURE", failure });
        return;
      }
      // A settled rent was paid: its energy may still be usable, else the refund is owed.
      const earlier = {
        paid: seenPaid || settlement === "settled",
        block:
          before.failureKind === SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED
            ? before.transferBlock
            : null,
      };
      const wait = await pollDelivery(seam, paymentTxId, null, isStale, earlier);
      // Only an undelivered paid rent ends with its order: a delivered one keeps its energy.
      if (settlement === "settled" && wait?.status === "undelivered" && !isStale()) {
        dispatch({ type: "RENT_CLOSED" });
      }
    },
    [pollDelivery, releasePendingOperation],
  );

  const retry = useCallback(() => {
    const {
      failureKind,
      failureError,
      paymentTxId,
      rentOrderRejection,
      transferBlock,
      rentClosed,
    } = stateRef.current;
    if (rentClosed && failureKind === SPONSORED_FAILURE_KIND.DELIVERY_FAILED) {
      reset();
      return;
    }
    switch (failureKind) {
      case SPONSORED_FAILURE_KIND.PAYMENT_FAILED:
      case SPONSORED_FAILURE_KIND.PAYMENT_EXPIRED:
        reset();
        return;
      case SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED:
      case SPONSORED_FAILURE_KIND.DELIVERY_FAILED:
      case SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED:
        runExclusively(async isStale => {
          const seam = await getSeam();
          if (!seam || !paymentTxId || !mainAccountId || isStale()) return;
          // Shows the check running: the order's state can take long to read on a slow node.
          dispatch({ type: "POLLING_START" });
          try {
            await checkRentAgain(seam, paymentTxId, mainAccountId, isStale, {
              failureKind,
              transferBlock,
            });
          } catch (error) {
            log(LOG_TYPE, "rent check failed", { error });
            if (!isStale()) {
              dispatch({
                type: "POLLING_FAILURE",
                failure: {
                  kind: failureKind,
                  error: failureError ?? new SponsoredPaymentUnconfirmedError(),
                  block: transferBlock ?? undefined,
                },
              });
            }
          }
        }).catch(error => log(LOG_TYPE, "rent check not started", { error }));
        return;
    }
    const binding = bindingRef.current;
    // Accepting the new price is a new approval of the same offer: its ceiling is fixed again.
    if (rentOrderRejection?.reason === "priceAboveApproved" && binding) {
      const offer = { ...binding.offer, rent: rentOrderRejection.offered.amount };
      bindingRef.current = { generation: generationRef.current, offer, ceiling: null };
      dispatch({ type: "BIND", offer });
    }
    dispatch({ type: "RETRY" });
  }, [getSeam, runExclusively, checkRentAgain, reset, mainAccountId]);

  // Unmount skips reset(): invalidate so an in-flight submit is dropped.
  useEffect(() => {
    // StrictMode runs this cleanup and setup again on a live flow.
    closedRef.current = false;
    return () => {
      closedRef.current = true;
      generationRef.current += 1;
    };
  }, []);

  const actions = useMemo(
    () => ({
      approveOffer,
      craftRent,
      startRentPayment,
      sendTransfer,
      onTransferSuccess,
      onTransferError,
      retry,
      reset,
    }),
    [
      approveOffer,
      craftRent,
      startRentPayment,
      sendTransfer,
      onTransferSuccess,
      onTransferError,
      retry,
      reset,
    ],
  );

  return { state, actions };
}
