import { isDeviceDisconnectedError } from "@features/platform-device-intent";
import {
  DisconnectedDevice,
  DisconnectedDeviceDuringOperation,
} from "@ledgerhq/hw-transport/errors";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { TransactionRefusedOnDevice } from "@ledgerhq/live-common/errors";
import { getIsSwapRetryPending, toExchangeError } from "@ledgerhq/live-common/exchange/error";
import {
  buildExchangeAppRequest,
  getExchangeMainAccounts,
} from "@ledgerhq/live-common/exchange/intents/exchangeAppRequest";
import type {
  CompleteExchangeIntentResult,
  ShowExchangeErrorIntentInput,
  StartExchangeIntentResult,
} from "@ledgerhq/live-common/exchange/intents/index";
import type { Exchange } from "@ledgerhq/live-common/exchange/types";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import type {
  ExchangeUiHooks,
  SwapUiRequest,
} from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { buildDeviceInitializationInput } from "LLD/components/DeviceIntentExecutor/ContextInitializer/utils/buildDeviceInitializationInput";
import type { InitializationInput } from "LLD/components/DeviceIntentExecutor/types";
import { DrawerClosedError } from "./errors";
import { SessionCore, type SessionPhase, type SessionSnapshot } from "./sessionCore";

type Start = Parameters<ExchangeUiHooks["custom.exchange.start"]>[0] & {
  continuesOnDevice: boolean;
};
type Confirm = {
  exchangeParams: SwapUiRequest;
  onSuccess: (operation: Operation) => void;
  onCancel: (error: Error) => void;
};
type Bindings = {
  start: Start;
  confirm: Confirm;
  initialization: InitializationInput;
  signed: SignedOperation;
  details: ShowExchangeErrorIntentInput;
};
export type ExchangeSessionPhase = SessionPhase<Bindings>;
export type ExchangeSession = SessionSnapshot<Bindings>;
type Broadcast = Extract<ExchangeSessionPhase, { step: "broadcast" }>;
type Outcome = StartExchangeIntentResult | CompleteExchangeIntentResult;
type FailedOutcome = Extract<Outcome, { status: "failed" }>;

function initialize(exchange: Partial<Exchange> | undefined) {
  return buildDeviceInitializationInput({
    appRequest: buildExchangeAppRequest(getExchangeMainAccounts(exchange)),
    flow: FlowName.unknown,
  });
}

function isDisconnect(error: Error): boolean {
  return (
    isDeviceDisconnectedError(error) ||
    error instanceof DisconnectedDevice ||
    error instanceof DisconnectedDeviceDuringOperation
  );
}

export class ExchangeDeviceSession {
  private readonly core = new SessionCore<Bindings>();
  exchangeType?: number;
  private attempt: symbol = Symbol();
  private opening?: Start | Confirm;
  private preparingBroadcast?: Broadcast;
  private outcome?: Outcome;
  private closed = false;
  private cancelPending?: (error: Error) => void;
  readonly subscribe = this.core.subscribe;
  readonly getSnapshot = this.core.getSnapshot;

  constructor(
    readonly signal: AbortSignal,
    readonly manifest: { id: string; name: string },
    private readonly release: (result?: SwapUiRequest) => void,
    private readonly prepare = initialize,
  ) {}

  get currentAttempt(): symbol {
    return this.attempt;
  }

  owns(attempt: symbol): boolean {
    return !this.closed && !this.signal.aborted && this.attempt === attempt;
  }

  async run<T>(handler: () => Promise<T>): Promise<T> {
    const cancelled = new Promise<never>((_, reject) => {
      this.cancelPending = reject;
    });
    try {
      return await Promise.race([handler(), cancelled]);
    } finally {
      this.cancelPending = undefined;
      const phase = this.getSnapshot()?.phase;
      if (!phase || phase.step === "awaiting-complete") this.finish();
    }
  }

  beginAttempt() {
    if (this.closed || this.signal.aborted) throw new DrawerClosedError();
    this.attempt = Symbol();
  }

  start(request: Start) {
    this.exchangeType = ExchangeType[request.exchangeParams.exchangeType];
    void this.open({ step: "start", request });
  }

  confirm(request: Confirm, continuous: boolean) {
    this.exchangeType = request.exchangeParams.exchangeType;
    if (!continuous) {
      void this.open({ step: "confirm", request });
    } else if (this.getSnapshot()?.phase.step === "awaiting-complete") {
      this.core.transition({ step: "confirm", request });
    } else {
      request.onCancel(new DrawerClosedError());
    }
  }

  private async open(phase: Extract<ExchangeSessionPhase, { step: "start" | "confirm" }>) {
    const attempt = this.attempt;
    this.opening = phase.request;
    try {
      const input = await this.prepare(phase.request.exchangeParams.exchange);
      if (!this.owns(attempt)) return;
      this.opening = undefined;
      this.core.open(phase, input);
    } catch (error) {
      if (!this.owns(attempt)) return;
      this.opening = undefined;
      phase.request.onCancel(toExchangeError(error));
    }
  }

  record(phase: ExchangeSessionPhase, result: Outcome) {
    if (this.getSnapshot()?.phase === phase) this.outcome = result;
  }

  completePhase(phase: ExchangeSessionPhase) {
    if (this.getSnapshot()?.phase !== phase || (phase.step !== "start" && phase.step !== "confirm"))
      return;
    const result = this.outcome;
    this.outcome = undefined;
    if (!result) return this.failPhase(phase, new Error("Exchange job completed without a result"));
    if (result.status === "failed") return this.failPhase(phase, result.error, result);
    if (phase.step === "start" && result.status === "started") {
      if (phase.request.continuesOnDevice) this.core.transition({ step: "awaiting-complete" });
      else this.finish();
      const { nonce, device, exchangeAppVersion, signingAppName, signingAppVersion } = result;
      phase.request.onSuccess(nonce, device, {
        exchangeAppVersion,
        signingAppName,
        signingAppVersion,
      });
    } else if (phase.step === "confirm" && result.status === "refused") {
      this.core.transition({
        step: "refused",
        request: phase.request,
        error: result.error ?? new TransactionRefusedOnDevice(),
      });
    } else if (phase.step === "confirm" && result.status === "signed") {
      this.core.transition({
        step: "broadcast",
        request: phase.request,
        signedOperation: result.signedOperation,
      });
    } else {
      this.failPhase(phase, new Error("Unexpected exchange job result"));
    }
  }

  failPhase(phase: ExchangeSessionPhase, error: Error, result?: FailedOutcome) {
    const session = this.getSnapshot();
    if (session?.phase !== phase) return;
    this.outcome = undefined;
    if (phase.step === "start") {
      this.failStart(phase, session.initializationInput, error, result);
    } else if (phase.step === "confirm" || phase.step === "broadcast") {
      this.failConfirmation(phase.request, error, result);
    }
  }

  private failStart(
    phase: Extract<ExchangeSessionPhase, { step: "start" }>,
    initializationInput: InitializationInput,
    error: Error,
    result?: FailedOutcome,
  ) {
    if (isDisconnect(error)) {
      this.core.open({ ...phase }, initializationInput);
      return;
    }
    this.core.transition({ step: "error", details: { error } });
    phase.request.onCancel(error, result && "device" in result ? result.device : undefined);
  }

  private failConfirmation(request: Confirm, error: Error, result?: FailedOutcome) {
    const params = request.exchangeParams;
    if (getIsSwapRetryPending(params, error)) {
      this.core.transition({ step: "awaiting-complete" });
    } else {
      const { exchange, provider } = params;
      this.core.transition({
        step: "error",
        details: {
          error,
          provider,
          deviceModelId: result && "deviceModelId" in result ? result.deviceModelId : undefined,
          sourceCurrencyId: exchange.fromCurrency.id,
          targetCurrencyId: "toCurrency" in exchange ? exchange.toCurrency?.id : undefined,
        },
      });
    }
    request.onCancel(error);
  }

  showError(error: Error): boolean {
    const phase = this.getSnapshot()?.phase;
    if (phase?.step === "refused") return true;
    if (phase?.step === "error") {
      this.core.transition({ ...phase, details: { ...phase.details, error } });
      return true;
    }
    if (phase?.step !== "awaiting-complete") return false;
    this.core.transition({ step: "error", details: { error } });
    return true;
  }

  prepareBroadcast(phase: Broadcast): boolean {
    if (
      !this.owns(this.attempt) ||
      this.getSnapshot()?.phase !== phase ||
      this.preparingBroadcast === phase
    )
      return false;
    this.preparingBroadcast = phase;
    return true;
  }

  startBroadcast(phase: Broadcast): boolean {
    if (this.closed || this.signal.aborted || !this.core.startBroadcast(phase)) return false;
    this.cancelPending = undefined;
    return true;
  }

  broadcastSucceeded(phase: Broadcast, operation: Operation) {
    if (!this.core.settleBroadcast(phase)) return;
    if (this.getSnapshot()?.phase === phase) this.finish(phase.request.exchangeParams);
    phase.request.onSuccess(operation);
  }

  broadcastFailed(phase: Broadcast, error: Error) {
    const submitted = this.core.settleBroadcast(phase);
    if (this.getSnapshot()?.phase === phase) this.failPhase(phase, error);
    else if (submitted) phase.request.onCancel(error);
  }

  deviceDisconnected(session: ExchangeSession) {
    const current = this.getSnapshot();
    if (current?.id !== session.id) return;
    if (current.phase.step === "start" && this.outcome?.status !== "started") return;
    if (current.phase.step === "error") {
      this.core.transition({ ...current.phase, deviceDisconnected: true });
      return;
    }
    this.cancel(new DisconnectedDeviceDuringOperation());
  }

  cancel(error: Error = new DrawerClosedError()) {
    if (this.closed) return;
    const phase = this.getSnapshot()?.phase;
    this.closed = true;
    this.release();
    this.opening?.onCancel(error);
    this.core.close(error);
    if (!phase || (phase.step === "awaiting-complete" && !this.opening))
      this.cancelPending?.(error);
  }

  private finish(request?: SwapUiRequest) {
    if (this.closed) return;
    this.closed = true;
    this.core.close();
    this.release(request);
  }
}
