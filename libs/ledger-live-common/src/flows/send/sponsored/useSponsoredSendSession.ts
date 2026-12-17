import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/index";
import type { Account, AccountLike, Operation } from "@ledgerhq/types-live";
import { getMainAccount } from "../../../account/index";
import { buildGenericTransactionIntent } from "../../../bridge/generic-coin-framework/buildIntent";
import { getSponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import type {
  RentNetworkFees,
  RentPayment,
  SponsoredCoinApi,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  areRentsLoaded,
  subscribeRents,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import type { GenericTransaction } from "../../../bridge/generic-coin-framework/types";
import type { Transaction } from "../../../generated/types";
import { SponsoredRentNotReservedError, SponsoredSendUnavailableError } from "./errors";
import { failureCategory } from "./failureCategory";
import { findFeeTokenAccount, tokenSpendableAfterPending } from "./feeAsset";
import { getRentShortfall } from "./offerAffordability";
import { buildRentReservationOperation } from "./rentReservation";
import { SPONSORED_PHASE } from "./types";
import type { SponsoredEligibility, SponsoredState } from "./types";
import { usePendingRentDelivery } from "./usePendingRentDelivery";
import { useSponsoredSendOrchestration } from "./useSponsoredSendOrchestration";
import type { RentReservation, SponsoredSendActions } from "./useSponsoredSendOrchestration";

const SEAM_KIND = "local";
const LOG_TYPE = "sponsored-send";

// A TRC10 never matches the pay asset, so only its type matters here.
function sentAsset(account: AccountLike | null | undefined): AssetInfo | null {
  if (!account) return null;
  return account.type === "TokenAccount"
    ? { type: account.token.tokenType, assetReference: account.token.contractAddress }
    : { type: "native" };
}

export type SponsoredSendIntent = Awaited<ReturnType<typeof buildGenericTransactionIntent>>;

function sameValue(a: unknown, b: unknown): boolean {
  return a === b || (BigNumber.isBigNumber(a) && BigNumber.isBigNumber(b) && a.eq(b));
}

function entriesWithoutSponsored(transaction: Transaction): [string, unknown][] {
  return Object.entries(transaction).filter(([key]) => key !== "sponsored");
}

// The intent leaves out `sponsored`, so toggling the fee pick needn't rebuild it and re-quote.
function differsOnlyInSponsored(
  previous: Transaction | null | undefined,
  next: Transaction | null | undefined,
): boolean {
  if (!previous || !next) return false;
  const previousValues = new Map(entriesWithoutSponsored(previous));
  const nextEntries = entriesWithoutSponsored(next);
  return (
    nextEntries.length === previousValues.size &&
    nextEntries.every(
      ([key, value]) => previousValues.has(key) && sameValue(previousValues.get(key), value),
    )
  );
}

export type UseSponsoredSendSessionParams = Readonly<{
  enabled: boolean;
  account: AccountLike | null | undefined;
  parentAccount: Account | null | undefined;
  transaction: Transaction | null | undefined;
  /** Files an optimistic op on the main account: the app owns the account store. */
  reservePendingOperation: (mainAccountId: string, operation: Operation) => void;
  /** Drops the ops filed for a transaction. */
  releasePendingOperation: (mainAccountId: string, txId: string) => void;
}>;

export type SponsoredSendSession = Readonly<{
  mainAccount: Account | null;
  seam: SponsoredCoinApi | null;
  /** Null while it rebuilds after an edit, and when the builder rejects the transaction. */
  intent: SponsoredSendIntent | null;
  /** Meaningful only with a seam; asked once per loaded seam, never per edit or asset switch. */
  eligibility: SponsoredEligibility;
  /** The builder rejected the current transaction, so no quote is coming until the next edit. */
  intentFailed: boolean;
  /** The intent is being rebuilt: it lands, or `intentFailed` is set. */
  intentPending: boolean;
  state: SponsoredState;
  actions: SponsoredSendActions;
  /** A rent paid outside the active flow isn't settled: the sponsored option stays off, or it could pay twice. */
  rentArriving: boolean;
  /** When that rent's energy landed, in ms since epoch. */
  rentDeliveredAt: number | null;
}>;

/** The app-agnostic half of a sponsored send; fee selection and display stay with each app. */
export function useSponsoredSendSession({
  enabled,
  account,
  parentAccount,
  transaction,
  reservePendingOperation,
  releasePendingOperation,
}: UseSponsoredSendSessionParams): SponsoredSendSession {
  const mainAccount = useMemo(
    () => (account ? getMainAccount(account, parentAccount) : null),
    [account, parentAccount],
  );
  const network = mainAccount?.currency.id ?? "";

  // A saved rent can hold this account, so nothing is offered until they're read.
  const rentsLoaded = useSyncExternalStore(subscribeRents, areRentsLoaded);

  const [seam, setSeam] = useState<SponsoredCoinApi | null>(null);
  useEffect(() => {
    let ignore = false;
    setSeam(null);
    if (!enabled || !rentsLoaded || !network) return;
    getSponsoredCoinApi(network, SEAM_KIND).then(
      resolved => {
        if (!ignore) setSeam(resolved);
      },
      error => {
        log(LOG_TYPE, "sponsored seam failed to load", { network, error });
        if (!ignore) setSeam(null);
      },
    );
    return () => {
      ignore = true;
    };
  }, [enabled, rentsLoaded, network]);

  // Asking Tronify discloses the user's IP, so only a send it could sponsor is worth the call.
  const asset = sentAsset(account);
  const paysFee = seam != null && asset != null && seam.paysFeeIn(asset);

  // One question per loaded seam, asked when a send that pays the fee first appears. The verdict is
  // keyed by its seam, so a re-created seam drops it and a late answer of the old one never shows.
  const [verdict, setVerdict] = useState<{
    seam: SponsoredCoinApi;
    value: "allowed" | "blocked";
  } | null>(null);
  const askedSeamRef = useRef<SponsoredCoinApi | null>(null);
  const currentSeamRef = useRef(seam);
  useEffect(() => {
    currentSeamRef.current = seam;
  }, [seam]);
  useEffect(() => {
    if (!seam || !paysFee || askedSeamRef.current === seam) return;
    askedSeamRef.current = seam;
    const settle = (value: "allowed" | "blocked") => {
      if (currentSeamRef.current === seam) setVerdict({ seam, value });
    };
    seam.checkEligibility().then(
      answer => settle(answer === "allowed" ? "allowed" : "blocked"),
      error => {
        log(LOG_TYPE, "sponsored eligibility check failed", {
          network,
          provider: seam.providerName,
          ...failureCategory(error),
        });
        settle("blocked");
      },
    );
  }, [seam, paysFee, network]);

  // Derived, so the first render of a send that doesn't pay the fee is already `notApplicable`.
  let eligibility: SponsoredEligibility = "pending";
  if (seam && !paysFee) eligibility = "notApplicable";
  else if (seam && verdict?.seam === seam) eligibility = verdict.value;

  const [intentTransaction, setIntentTransaction] = useState(transaction);
  if (
    intentTransaction !== transaction &&
    !differsOnlyInSponsored(intentTransaction, transaction)
  ) {
    setIntentTransaction(transaction);
  }

  const [intent, setIntent] = useState<SponsoredSendIntent | null>(null);
  const [intentFailed, setIntentFailed] = useState(false);
  useEffect(() => {
    let ignore = false;
    setIntentFailed(false);

    if (!enabled || !mainAccount || !intentTransaction || !seam) {
      setIntent(null);
      return;
    }

    // Clear first so Review can't craft against the previous transaction's intent during the rebuild.
    setIntent(null);

    void (async () => {
      try {
        const result = await buildGenericTransactionIntent(
          mainAccount.currency.family,
          SEAM_KIND,
          mainAccount,
          intentTransaction as unknown as GenericTransaction,
        );
        if (!ignore) setIntent(result);
      } catch (error) {
        // The builder rejects a mid-edit transaction.
        log(LOG_TYPE, "sponsored intent build failed", { error });
        if (!ignore) setIntentFailed(true);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [enabled, mainAccount, intentTransaction, seam]);

  // A ref, so unmemoized callbacks can't rebuild the orchestration's actions.
  const accountStoreRef = useRef({ reservePendingOperation, releasePendingOperation });
  useEffect(() => {
    accountStoreRef.current = { reservePendingOperation, releasePendingOperation };
  }, [reservePendingOperation, releasePendingOperation]);

  // A ref, so an account sync can't rebuild the orchestration's actions.
  const sendRef = useRef({ mainAccount, account, transaction });
  useEffect(() => {
    sendRef.current = { mainAccount, account, transaction };
  }, [mainAccount, account, transaction]);
  const getCurrentRentShortfall = useCallback((rent: RentPayment, networkFees: RentNetworkFees) => {
    const { mainAccount, account, transaction } = sendRef.current;
    if (!mainAccount || !account || !transaction) throw new SponsoredSendUnavailableError();
    return getRentShortfall({ mainAccount, account, transaction, rent, networkFees });
  }, []);

  const getSendAccount = useCallback(() => sendRef.current.mainAccount, []);
  const mainAccountId = mainAccount?.id ?? null;
  const filePendingOperation = useCallback(
    (operation: Operation) => {
      if (mainAccountId) {
        accountStoreRef.current.reservePendingOperation(mainAccountId, operation);
      }
    },
    [mainAccountId],
  );
  const releaseOperation = useCallback(
    (txId: string) => {
      if (mainAccountId) accountStoreRef.current.releasePendingOperation(mainAccountId, txId);
    },
    [mainAccountId],
  );
  const isAmountCovered = useCallback((amount: bigint): boolean => {
    const sentFrom = sendRef.current.account;
    if (sentFrom?.type !== "TokenAccount") throw new SponsoredSendUnavailableError();
    return tokenSpendableAfterPending(sentFrom).gte(amount.toString());
  }, []);

  const reserveRentPayment = useCallback(
    ({
      paymentTxId,
      payerAddress,
      rentPayment,
      networkFee,
      reservationSequence,
    }: RentReservation) => {
      const paidInNative = rentPayment.asset.type === "native";
      const payingAccount = paidInNative
        ? mainAccount
        : findFeeTokenAccount(mainAccount, rentPayment.asset);
      const op =
        payingAccount &&
        buildRentReservationOperation({
          accountId: payingAccount.id,
          payerAddress,
          paymentTxId,
          rentAmount: rentPayment.amount,
          networkFee: paidInNative ? networkFee : 0n,
          reservationSequence,
        });
      if (!mainAccount || !op) throw new SponsoredRentNotReservedError();
      // Filed on the parent: addPendingOperation routes the op to the sub-account it names.
      accountStoreRef.current.reservePendingOperation(mainAccount.id, op);
    },
    [mainAccount],
  );

  const { state, actions } = useSponsoredSendOrchestration({
    network,
    kind: SEAM_KIND,
    intent,
    mainAccountId,
    getMainAccount: getSendAccount,
    getRentShortfall: getCurrentRentShortfall,
    isAmountCovered,
    reserveRentPayment,
    filePendingOperation,
    releasePendingOperation: releaseOperation,
  });

  const { rentArriving, deliveredAt: rentDeliveredAt } = usePendingRentDelivery({
    mainAccountId,
    seam,
    idle: state.phase === SPONSORED_PHASE.IDLE,
    releasePendingOperation: releaseOperation,
  });

  // Excludes `sponsored`: toggling the fee option must not discard a crafted order. A max send keys
  // on "max" rather than its amount, which prepareTransaction keeps re-deriving from the balance.
  const rentIntentKey = [
    account?.id,
    parentAccount?.id,
    transaction?.recipient,
    transaction?.useAllAmount ? "max" : transaction?.amount?.toString(),
    transaction?.subAccountId,
  ].join("|");

  // Compared by key: `actions` changes on every intent or account rebuild (e.g. the TX-A
  // reservation), which alone must not reset mid-flow.
  const lastRentIntentKeyRef = useRef(rentIntentKey);
  useEffect(() => {
    if (lastRentIntentKeyRef.current === rentIntentKey) return;
    lastRentIntentKeyRef.current = rentIntentKey;
    actions.reset();
  }, [rentIntentKey, actions]);

  const intentPending = !!seam && !!mainAccount && !!intentTransaction && !intent && !intentFailed;

  return useMemo(
    () => ({
      mainAccount,
      seam,
      eligibility,
      intent,
      intentFailed,
      intentPending,
      state,
      actions,
      rentArriving,
      rentDeliveredAt,
    }),
    [
      mainAccount,
      seam,
      eligibility,
      intent,
      intentFailed,
      intentPending,
      state,
      actions,
      rentArriving,
      rentDeliveredAt,
    ],
  );
}
