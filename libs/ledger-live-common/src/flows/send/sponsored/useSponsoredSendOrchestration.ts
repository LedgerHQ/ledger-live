import type { AccountId } from "@ledgerhq/types-live";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type MutableRefObject,
} from "react";
import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import { getSponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import type {
  EnergyRentOrder,
  EnergyRentRequest,
  RentOrderRejection,
  RentPayment,
  SponsoredCoinApi,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "../../../bridge/generic-coin-framework/sponsored";
import { sameAsset, sameTransfer, sponsoredTransferOf } from "./approvedOffer";
import {
  SponsoredAmountShortfallError,
  SponsoredFeeNotApprovedError,
  SponsoredPayAssetMismatchError,
  SponsoredPaymentExpiredError,
  SponsoredRentNotReservedError,
  SponsoredRentPendingError,
  SponsoredRentShortfallError,
  SponsoredSendUnavailableError,
  SponsoredTransferChangedError,
} from "./errors";
import type { SponsoredShortfall } from "./offerAffordability";
import { PENDING_RENT_EXPIRY_MARGIN_MS, getPendingRent, recordPendingRent } from "./pendingRents";
import { SPONSORED_FAILURE_KIND, SPONSORED_PHASE } from "./types";
import type { ApprovedSponsoredOffer, SponsoredState, SponsoredTransfer } from "./types";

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
  pollOpts?: { intervalMs?: number; timeoutMs?: number };
  /** Held from a payment's submit until it lands; another Send's pending rent blocks a new order
   * and payment. */
  mainAccountId?: AccountId | null;
  /** What paying this rent now would lack, net of pending sends: the chain doesn't show those, so
   * the coin's own balance check misses them. */
  getRentShortfall: (
    rent: RentPayment,
    networkFees: SponsoredFeeQuote["networkFees"],
  ) => SponsoredShortfall | null;
  /** Whether the sent token covers this amount now, net of pending sends. */
  isAmountCovered: (amount: bigint) => boolean;
  /** Locks the rent on the account that pays it. Called right before the payment is submitted: a
   * throw keeps it from being sent. */
  reserveRentPayment: (reservation: RentReservation) => void;
  // Fires even after reset/unmount: TX-A may already be on-chain.
  onRentPaymentBroadcast?: (info: {
    paymentTxId?: string;
    payerAddress: string;
    rentPayment: RentPayment;
    orderId: string;
    receiverAddress: string | null;
    energyNeeded: bigint | null;
    paymentExpiresAt: number;
    /** The provider reported it failed, yet it may still land: remember it, but release its lock. */
    reportedFailed?: boolean;
  }) => void;
}>;

export type SponsoredSendActions = Readonly<{
  /** Keeps the offer approved at the press on Review: its quote may expire before the first craft. */
  approveOffer: (offer: ApprovedSponsoredOffer) => void;
  /** `approvedOffer` is the sponsored option approved on Review. A cycle's first craft binds it and
   * its retries reuse it; null with nothing bound fails the craft. */
  craftRent: (approvedOffer: ApprovedSponsoredOffer | null) => Promise<void>;
  // Callbacks pass the paymentTxId captured when their device step started; a stale cycle's is dropped.
  startRentPayment: (combinedSignature: string, signedPaymentTxId: string | null) => Promise<void>;
  onTransferSuccess: (signedPaymentTxId: string | null) => void;
  onTransferError: (error: Error, signedPaymentTxId: string | null) => void;
  /** A no-op while `retryLockedUntil` is ahead. After a price rise, retrying accepts the offered
   * price and binds the next order to it. */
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
  paymentTxId: null,
  failureKind: null,
  failureError: null,
  rentOrderRejection: null,
  retryLockedUntil: null,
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
    }
  | { type: "CRAFT_FAILURE"; error: Error; rejection: RentOrderRejection | null }
  | { type: "SUBMIT_FAILURE"; error: Error; paymentSent: boolean }
  | { type: "POLLING_START"; paymentTxId?: string }
  | { type: "DELIVERY_SUCCESS"; paymentTxId?: string }
  | { type: "DELIVERY_FAILURE"; error: Error; paymentTxId?: string }
  | { type: "TRANSFER_SUCCESS"; signedPaymentTxId: string | null }
  | { type: "TRANSFER_FAILURE"; error: Error; signedPaymentTxId: string | null }
  | { type: "RETRY" }
  | { type: "RESET" };

function isCurrentCycle(state: SponsoredState, signedPaymentTxId: string | null): boolean {
  return signedPaymentTxId !== null && signedPaymentTxId === state.paymentTxId;
}

const retryLockFor = (order: EnergyRentOrder | null): number | null =>
  order ? order.paymentExpiresAt + PENDING_RENT_EXPIRY_MARGIN_MS : null;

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
        paymentTxId: action.paymentTxId,
        failureKind: null,
        failureError: null,
        rentOrderRejection: null,
        retryLockedUntil: null,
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
        // The provider may still hold a payment it reported as failed.
        retryLockedUntil: action.paymentSent ? retryLockFor(state.order) : null,
      };
    case "POLLING_START":
      return {
        ...state,
        phase: SPONSORED_PHASE.POLLING,
        paymentTxId: action.paymentTxId ?? state.paymentTxId,
      };
    case "DELIVERY_SUCCESS":
      return {
        ...state,
        phase: SPONSORED_PHASE.TRANSFER,
        paymentTxId: action.paymentTxId ?? state.paymentTxId,
      };
    case "TRANSFER_SUCCESS":
      if (state.phase !== SPONSORED_PHASE.TRANSFER) return state;
      if (!isCurrentCycle(state, action.signedPaymentTxId)) return state;
      return {
        ...state,
        phase: SPONSORED_PHASE.DONE,
        failureKind: null,
        failureError: null,
      };
    case "DELIVERY_FAILURE":
      // Funds may have moved: never RENT_PAYMENT, or a retry would pay twice.
      return {
        ...state,
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.DELIVERY_FAILED,
        failureError: action.error,
        paymentTxId: action.paymentTxId ?? state.paymentTxId,
        retryLockedUntil: retryLockFor(state.order),
      };
    case "TRANSFER_FAILURE":
      if (state.phase !== SPONSORED_PHASE.TRANSFER) return state;
      if (!isCurrentCycle(state, action.signedPaymentTxId)) return state;
      return {
        ...state,
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.TRANSFER,
        failureError: action.error,
      };
    case "RETRY": {
      switch (state.failureKind) {
        case SPONSORED_FAILURE_KIND.RENT_PAYMENT:
        case SPONSORED_FAILURE_KIND.DELIVERY_FAILED:
          return {
            ...state,
            phase: SPONSORED_PHASE.RENT_SIGNING,
            order: null,
            toSign: null,
            rentPayment: null,
            payerAddress: null,
            receiverAddress: null,
            energyNeeded: null,
            paymentTxId: null,
            failureKind: null,
            failureError: null,
            rentOrderRejection: null,
            retryLockedUntil: null,
          };
        case SPONSORED_FAILURE_KIND.TRANSFER:
          return {
            ...state,
            phase: SPONSORED_PHASE.TRANSFER,
            failureKind: null,
            failureError: null,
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

/** On-chain is authoritative; provider status is advisory (ADR-058 C4). */
async function onChainDelivered(
  seam: SponsoredCoinApi,
  target: { receiverAddress: string; energyNeeded: bigint },
): Promise<boolean> {
  try {
    return await seam.isEnergyDelivered(target);
  } catch {
    return false;
  }
}

/**
 * ADR-058 C4: delivered on-chain → TX-C; never sent, or reported failed → SUBMIT_FAILURE;
 * otherwise DELIVERY_FAILURE, so a retry never pays twice. NOTE(LIVE-32780): DELIVERY_FAILED still
 * re-crafts.
 */
async function reconcileSubmitFailure(
  error: Error,
  ctx: Readonly<{
    submitAttempted: boolean;
    seam: SponsoredCoinApi | null;
    orderId: string;
    payerAddress?: string;
    paymentTxId?: string;
    target?: { receiverAddress: string; energyNeeded: bigint };
  }>,
): Promise<Action> {
  const { submitAttempted, seam, orderId, payerAddress, paymentTxId, target } = ctx;
  if (!submitAttempted || !seam) return { type: "SUBMIT_FAILURE", error, paymentSent: false };
  const readFundsMayHaveMoved = async (): Promise<boolean> => {
    if (!payerAddress) return true;
    try {
      const status = await seam.getEnergyRentStatus({ orderId, payerAddress });
      return status !== "failed";
    } catch {
      // Unconfirmed: assume it may have landed, to avoid a double charge.
      return true;
    }
  };
  // Only after a submit: prior on-chain energy isn't this order's delivery.
  const readDelivered = async (): Promise<boolean> =>
    target ? onChainDelivered(seam, target) : false;
  // Both reads catch internally, so Promise.all never short-circuits.
  const [fundsMayHaveMoved, delivered] = await Promise.all([
    readFundsMayHaveMoved(),
    readDelivered(),
  ]);
  if (delivered) {
    return { type: "DELIVERY_SUCCESS", paymentTxId };
  }
  return fundsMayHaveMoved
    ? { type: "DELIVERY_FAILURE", error, paymentTxId }
    : { type: "SUBMIT_FAILURE", error, paymentSent: true };
}

/** A failed or timed-out delivery isn't definitive: one last on-chain read can salvage it
 * (ADR-058 C4). */
async function reconcileDeliveryOutcome(
  error: Error & { paymentTxId?: string },
  ctx: Readonly<{
    seam: SponsoredCoinApi;
    target: { receiverAddress: string; energyNeeded: bigint };
  }>,
): Promise<Action> {
  return (await onChainDelivered(ctx.seam, ctx.target))
    ? { type: "DELIVERY_SUCCESS" }
    : { type: "DELIVERY_FAILURE", error, paymentTxId: error?.paymentTxId };
}

type RentFlowContext = Readonly<{
  generation: number;
  generationRef: MutableRefObject<number>;
  dispatch: Dispatch<Action>;
}>;

/** The seam on a clean submit; null once a terminal action was dispatched or the flow was superseded. */
async function submitRentPayment(
  combinedSignature: string,
  args: Readonly<{
    order: EnergyRentOrder;
    payerAddress: string | null;
    paymentTxId?: string;
    target?: { receiverAddress: string; energyNeeded: bigint };
    getSeam: () => Promise<SponsoredCoinApi | null>;
    acquireHold: (seam: SponsoredCoinApi) => boolean;
    onPaymentSent: (reportedFailed?: boolean) => void;
  }>,
  ctx: RentFlowContext,
): Promise<SponsoredCoinApi | null> {
  let seam: SponsoredCoinApi | null = null;
  let submitAttempted = false;
  try {
    seam = await args.getSeam();
    // Checked before the irreversible submit, not after.
    if (ctx.generation !== ctx.generationRef.current) return null;
    if (!seam) throw new SponsoredSendUnavailableError();
    // Signing can take long enough that the provider couldn't land the payment in time.
    if (Date.now() >= args.order.paymentExpiresAt - PENDING_RENT_EXPIRY_MARGIN_MS) {
      throw new SponsoredPaymentExpiredError();
    }
    const signedTransaction = seam.buildSignedEnergyRentTransaction(
      args.order.transaction,
      combinedSignature,
    );
    // Taken with no await before the submit, so no other Send can pay too.
    if (!args.acquireHold(seam)) throw new SponsoredRentPendingError();
    submitAttempted = true;
    await seam.submitEnergyRentPayment({ orderId: args.order.orderId, signedTransaction });
  } catch (error) {
    log(LOG_TYPE, "rent payment submit failed", { error });
    const action = await reconcileSubmitFailure(error as Error, {
      submitAttempted,
      seam,
      orderId: args.order.orderId,
      payerAddress: args.payerAddress ?? undefined,
      paymentTxId: args.paymentTxId,
      target: args.target,
    });
    if (action.type === "DELIVERY_SUCCESS" || action.type === "DELIVERY_FAILURE") {
      args.onPaymentSent();
    } else if (action.type === "SUBMIT_FAILURE" && action.paymentSent) {
      // Before the generation check, so a Send closed meanwhile still holds it.
      args.onPaymentSent(true);
    }
    if (ctx.generation !== ctx.generationRef.current) return null;
    ctx.dispatch(action);
    return null;
  }
  args.onPaymentSent();
  return seam;
}

async function runDeliveryPoll(
  seam: SponsoredCoinApi,
  args: Readonly<{
    order: EnergyRentOrder;
    payerAddress: string;
    receiverAddress: string;
    energyNeeded: bigint;
    paymentTxId?: string;
    pollOpts?: { intervalMs?: number; timeoutMs?: number };
  }>,
  ctx: RentFlowContext & { pollAbortRef: MutableRefObject<AbortController | null> },
): Promise<void> {
  const abortController = new AbortController();
  ctx.pollAbortRef.current = abortController;
  ctx.dispatch({ type: "POLLING_START", paymentTxId: args.paymentTxId });
  try {
    await seam.awaitEnergyDelivery(
      { orderId: args.order.orderId, payerAddress: args.payerAddress },
      { receiverAddress: args.receiverAddress, energyNeeded: args.energyNeeded },
      { ...args.pollOpts, paymentTxId: args.paymentTxId, signal: abortController.signal },
    );
    if (ctx.generation !== ctx.generationRef.current) return;
    ctx.dispatch({ type: "DELIVERY_SUCCESS" });
  } catch (err) {
    // Aborted by reset/unmount: the flow that asked is gone.
    if (abortController.signal.aborted) return;
    log(LOG_TYPE, "energy delivery failed", { error: err });
    const error = err as Error & { paymentTxId?: string };
    const action = await reconcileDeliveryOutcome(error, {
      seam,
      target: { receiverAddress: args.receiverAddress, energyNeeded: args.energyNeeded },
    });
    if (ctx.generation !== ctx.generationRef.current) return;
    ctx.dispatch(action);
  } finally {
    if (ctx.pollAbortRef.current === abortController) ctx.pollAbortRef.current = null;
  }
}

/**
 * TRON Tronify sponsored send: pay TX-A (rent), await on-chain delivery, then the caller sends TX-C.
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

  const pollAbortRef = useRef<AbortController | null>(null);

  // TX-A is irreversible: never submit it twice concurrently.
  const inFlightRef = useRef(false);

  // Only the latest craftRent may commit: overlapping calls share a generation.
  const craftSeqRef = useRef(0);

  // The live offers reload and can be withdrawn mid-cycle; a retry keeps the offer the user approved.
  const bindingRef = useRef<RentBinding | null>(null);

  // Payments sent since the last reset: their retry lock, not the pending-rent store, gates a retry.
  const sentTxIdsRef = useRef(new Set<string>());
  const heldByAnotherRent = useCallback((): boolean => {
    const held = params.mainAccountId ? getPendingRent(params.mainAccountId) : null;
    return held !== null && !sentTxIdsRef.current.has(held.paymentTxId);
  }, [params.mainAccountId]);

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
        if (heldByAnotherRent()) throw new SponsoredRentPendingError();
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
        const built = await seam.buildEnergyRentRequest(intent, offer.rent, offer.feeOptionId);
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
    [getSeam, params.intent, heldByAnotherRent, bind, boundRequest, assertCovered],
  );

  const startRentPayment = useCallback(
    async (combinedSignature: string, signedPaymentTxId: string | null) => {
      const s = stateRef.current;
      const order = s.order;
      if (!order) return;
      // Only RENT_SIGNING may broadcast TX-A; the order outlives it.
      if (s.phase !== SPONSORED_PHASE.RENT_SIGNING) return;
      if (!isCurrentCycle(s, signedPaymentTxId)) return;
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      try {
        const generation = generationRef.current;
        const paymentTxId = s.paymentTxId ?? undefined;

        const holdAccount = (submitting: boolean) => {
          const mainAccountId = params.mainAccountId;
          if (
            !mainAccountId ||
            !paymentTxId ||
            !s.payerAddress ||
            !s.receiverAddress ||
            s.energyNeeded == null
          ) {
            return;
          }
          recordPendingRent(
            {
              mainAccountId,
              orderId: order.orderId,
              payerAddress: s.payerAddress,
              paymentTxId,
              receiverAddress: s.receiverAddress,
              energyNeeded: s.energyNeeded,
              submitting,
            },
            order.paymentExpiresAt,
          );
        };

        // The rent is locked first: if that throws, nothing is held and nothing is sent.
        const acquireHold = (seam: SponsoredCoinApi): boolean => {
          if (heldByAnotherRent()) return false;
          if (!paymentTxId || !s.payerAddress || !s.rentPayment || !s.boundOffer) {
            throw new SponsoredRentNotReservedError();
          }
          // The balance can have changed while the device was signing.
          assertCovered(s.rentPayment, s.boundOffer);
          params.reserveRentPayment({
            paymentTxId,
            payerAddress: s.payerAddress,
            rentPayment: s.rentPayment,
            networkFee: s.boundOffer.networkFees.rentPayment,
            reservationSequence: seam.reservationDedupKey(paymentTxId),
          });
          sentTxIdsRef.current.add(paymentTxId);
          holdAccount(true);
          return true;
        };

        const onPaymentSent = (reportedFailed = false) => {
          // The submit returned, so the chain can now show this payment's energy.
          holdAccount(false);
          if (!s.payerAddress || !s.rentPayment) return;
          params.onRentPaymentBroadcast?.({
            paymentTxId,
            payerAddress: s.payerAddress,
            rentPayment: s.rentPayment,
            orderId: order.orderId,
            receiverAddress: s.receiverAddress,
            energyNeeded: s.energyNeeded,
            paymentExpiresAt: order.paymentExpiresAt,
            reportedFailed,
          });
        };

        const ctx = { generation, generationRef, dispatch };
        const seam = await submitRentPayment(
          combinedSignature,
          {
            order,
            payerAddress: s.payerAddress,
            paymentTxId,
            // No target → no on-chain confirm → TX-C is never released.
            target:
              s.receiverAddress && s.energyNeeded != null
                ? { receiverAddress: s.receiverAddress, energyNeeded: s.energyNeeded }
                : undefined,
            getSeam,
            acquireHold,
            onPaymentSent,
          },
          ctx,
        );
        if (!seam) return;

        const payerAddress = s.payerAddress;
        const receiverAddress = s.receiverAddress;
        const energyNeeded = s.energyNeeded;
        if (!payerAddress || !receiverAddress || energyNeeded == null) {
          if (generation !== generationRef.current) return;
          dispatch({
            type: "DELIVERY_FAILURE",
            error: new Error("Missing rent order details; cannot poll energy delivery"),
          });
          return;
        }

        if (generation !== generationRef.current) return;
        await runDeliveryPoll(
          seam,
          {
            order,
            payerAddress,
            receiverAddress,
            energyNeeded,
            paymentTxId,
            pollOpts: params.pollOpts,
          },
          { ...ctx, pollAbortRef },
        );
      } finally {
        inFlightRef.current = false;
      }
    },
    [
      // Reads go through stateRef; oxlint miscounts the member dep.
      // oxlint-disable-next-line react/memo-dependencies
      getSeam,
      params.pollOpts,
      params.reserveRentPayment,
      params.onRentPaymentBroadcast,
      params.mainAccountId,
      heldByAnotherRent,
      assertCovered,
    ],
  );

  const onTransferSuccess = useCallback((signedPaymentTxId: string | null) => {
    dispatch({ type: "TRANSFER_SUCCESS", signedPaymentTxId });
  }, []);

  const onTransferError = useCallback((error: Error, signedPaymentTxId: string | null) => {
    dispatch({ type: "TRANSFER_FAILURE", error, signedPaymentTxId });
  }, []);

  const retry = useCallback(() => {
    const { retryLockedUntil, rentOrderRejection } = stateRef.current;
    if (retryLockedUntil !== null && Date.now() < retryLockedUntil) return;
    const binding = bindingRef.current;
    // Accepting the new price is a new approval of the same offer: its ceiling is fixed again.
    if (rentOrderRejection?.reason === "priceAboveApproved" && binding) {
      const offer = { ...binding.offer, rent: rentOrderRejection.offered.amount };
      bindingRef.current = { generation: generationRef.current, offer, ceiling: null };
      dispatch({ type: "BIND", offer });
    }
    dispatch({ type: "RETRY" });
  }, []);

  const reset = useCallback(() => {
    generationRef.current += 1;
    sentTxIdsRef.current = new Set();
    pollAbortRef.current?.abort();
    dispatch({ type: "RESET" });
  }, []);

  // Unmount skips reset(): invalidate so an in-flight submit is dropped.
  useEffect(
    () => () => {
      generationRef.current += 1;
      pollAbortRef.current?.abort();
    },
    [],
  );

  const actions = useMemo(
    () => ({
      approveOffer,
      craftRent,
      startRentPayment,
      onTransferSuccess,
      onTransferError,
      retry,
      reset,
    }),
    [approveOffer, craftRent, startRentPayment, onTransferSuccess, onTransferError, retry, reset],
  );

  return { state, actions };
}
