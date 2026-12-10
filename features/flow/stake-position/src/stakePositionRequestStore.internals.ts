import { StakePositionBusy } from "./errors";
import type {
  ShownStakePositionRequest,
  StakePositionOpenResult,
  StakePositionOrigin,
  StakePositionPhase,
  StakePositionRequestInput,
} from "./types";

export type StakePositionRequest = Readonly<{
  shown: ShownStakePositionRequest;
  phase: StakePositionPhase;
  owner: symbol;
  /** The caller left (its bridge session closed) while the request was committed. */
  isWithdrawn?: boolean;
  resolve: (result: StakePositionOpenResult) => void;
}>;

let currentRequest: StakePositionRequest | null = null;
let lastRequestId = 0;
let releasedRequestId = 0;
const listeners = new Set<() => void>();

const BUSY_PHASES: ReadonlySet<StakePositionPhase> = new Set(["signing", "committed"]);

export const getStakePositionRequest = () => currentRequest;

export const getLastStakePositionRequestId = () => lastRequestId;

export const getReleasedStakePositionRequestId = () => releasedRequestId;

function notifyListeners() {
  listeners.forEach(listener => listener());
}

export function setStakePositionRequest(request: StakePositionRequest | null) {
  currentRequest = request;
  notifyListeners();
}

export function subscribeToStakePositionRequest(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function releaseStakePositionRequest(id: number) {
  const isHeld = currentRequest?.shown.id === id;
  if (isHeld || id <= releasedRequestId || id > lastRequestId) return;
  releasedRequestId = id;
  notifyListeners();
}

export function requestStakePosition(
  input: StakePositionRequestInput & Readonly<{ origin: StakePositionOrigin }>,
  owner: symbol,
): Promise<StakePositionOpenResult> {
  const displacedRequest = currentRequest;
  if (displacedRequest && BUSY_PHASES.has(displacedRequest.phase)) {
    return Promise.reject(new StakePositionBusy("A stake position is being signed or broadcast"));
  }

  return new Promise(resolve => {
    lastRequestId += 1;
    const shown = { ...input, id: lastRequestId };
    setStakePositionRequest({ shown, phase: "open", owner, resolve });
    if (displacedRequest?.phase === "open") displacedRequest.resolve({ action: null });
  });
}
