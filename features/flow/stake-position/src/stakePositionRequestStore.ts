import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { StakePositionBusy } from "./errors";
import {
  getLastStakePositionRequestId,
  getReleasedStakePositionRequestId,
  getStakePositionRequest,
  releaseStakePositionRequest,
  requestStakePosition,
  setStakePositionRequest,
  subscribeToStakePositionRequest,
} from "./stakePositionRequestStore.internals";
import type {
  ShownStakePosition,
  ShownStakePositionRequest,
  StakePositionAction,
  StakePositionOpenResult,
  StakePositionOrigin,
  StakePositionPhase,
  StakePositionRequestInput,
} from "./types";

function findRequest(id: number) {
  const request = getStakePositionRequest();
  return request?.shown.id === id ? request : null;
}

const isBeforeSignature = (phase: StakePositionPhase) => phase === "open" || phase === "signing";

export function dismissStakePosition(id: number): void {
  const request = findRequest(id);
  if (request === null || request.phase === "committed") return;

  setStakePositionRequest(null);
  if (isBeforeSignature(request.phase)) request.resolve({ action: null });
}

export function startSigningStakePosition(id: number): void {
  const request = findRequest(id);
  if (request?.phase !== "open") return;

  setStakePositionRequest({ ...request, phase: "signing" });
}

/** Whether the request could still take its signature: only then may the transaction go out. */
export function commitStakePosition(id: number): boolean {
  const request = findRequest(id);
  if (request === null || !isBeforeSignature(request.phase)) return false;

  setStakePositionRequest({ ...request, phase: "committed" });
  return true;
}

export function reopenStakePosition(id: number): void {
  const request = findRequest(id);
  if (request?.phase !== "signing" && request?.phase !== "committed") return;

  setStakePositionRequest({ ...request, phase: "open" });
}

export function settleStakePosition(id: number, action: StakePositionAction): void {
  const request = findRequest(id);
  if (request === null || request.phase === "settled") return;

  setStakePositionRequest({ ...request, phase: "settled" });
  request.resolve({ action });
}

export function answerStakePositionUnavailable(id: number): void {
  const request = findRequest(id);
  if (request?.phase !== "open") return;

  setStakePositionRequest(null);
  const answer: StakePositionOpenResult =
    request.shown.origin === "earn" ? { action: null, reason: "unavailable" } : { action: null };
  request.resolve(answer);
}

export function abandonStakePosition(id: number): void {
  const request = findRequest(id);
  if (request === null) return;

  setStakePositionRequest(null);
  if (request.phase !== "settled") request.resolve({ action: null });
}

export function releaseStakePosition(id: number): void {
  releaseStakePositionRequest(id);
}

function dismissOwnRequestOf(owner: symbol) {
  const request = getStakePositionRequest();
  if (request?.owner === owner && isBeforeSignature(request.phase)) {
    dismissStakePosition(request.shown.id);
  }
}

/** The caller of a request: its end (a closed bridge session) withdraws a request not yet signed. */
export type StakePositionRequestOptions = Readonly<{ signal?: AbortSignal }>;

function requestUntil(
  input: StakePositionRequestInput & Readonly<{ origin: StakePositionOrigin }>,
  owner: symbol,
  signal: AbortSignal | undefined,
): Promise<StakePositionOpenResult> {
  if (signal?.aborted) return Promise.resolve({ action: null });

  const lastId = getLastStakePositionRequestId();
  const result = requestStakePosition(input, owner);
  const id = getLastStakePositionRequestId();
  if (signal === undefined || id === lastId) return result;

  // A request that is signed, or signed and broadcast, is not withdrawn: dismissing ignores it.
  const onAbort = () => dismissStakePosition(id);
  const stopListening = () => signal.removeEventListener("abort", onAbort);
  signal.addEventListener("abort", onAbort);
  result.then(stopListening, stopListening);
  return result;
}

export function useStakePositionRequester(
  origin: StakePositionOrigin,
): (
  input: StakePositionRequestInput,
  options?: StakePositionRequestOptions,
) => Promise<StakePositionOpenResult> {
  const [owner] = useState(() => Symbol("stake position requester"));

  useEffect(() => () => dismissOwnRequestOf(owner), [owner]);

  return useCallback(
    (input, options) => requestUntil({ ...input, origin }, owner, options?.signal),
    [origin, owner],
  );
}

function ignoreBusy(error: unknown) {
  if (!(error instanceof StakePositionBusy)) throw error;
}

export function useStakePositionOpener(
  origin: StakePositionOrigin,
): (input: StakePositionRequestInput) => void {
  const [owner] = useState(() => Symbol("stake position opener"));

  return useCallback(
    input => {
      requestStakePosition({ ...input, origin }, owner).catch(ignoreBusy);
    },
    [origin, owner],
  );
}

const NOTHING_SHOWN: ShownStakePosition = { request: null, phase: "closed" };

function closedRequestOf(request: ShownStakePositionRequest | null): ShownStakePosition {
  const isKept = request !== null && request.id > getReleasedStakePositionRequestId();
  return isKept ? { request, phase: "closed" } : NOTHING_SHOWN;
}

function createShownReader() {
  let shown = NOTHING_SHOWN;

  return (): ShownStakePosition => {
    const request = getStakePositionRequest();
    const next: ShownStakePosition =
      request === null
        ? closedRequestOf(shown.request)
        : { request: request.shown, phase: request.phase };
    if (next.request !== shown.request || next.phase !== shown.phase) shown = next;
    return shown;
  };
}

export function useShownStakePosition(): ShownStakePosition {
  const [readShown] = useState(createShownReader);

  return useSyncExternalStore(subscribeToStakePositionRequest, readShown, readShown);
}

const isStakePositionRequestHeld = () => getStakePositionRequest() !== null;

export function useIsStakePositionShown(): boolean {
  return useSyncExternalStore(
    subscribeToStakePositionRequest,
    isStakePositionRequestHeld,
    isStakePositionRequestHeld,
  );
}
