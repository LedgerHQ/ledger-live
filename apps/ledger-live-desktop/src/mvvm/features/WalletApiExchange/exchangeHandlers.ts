import { MissingSwapPayloadParamaters } from "@ledgerhq/live-common/errors";
import { ExchangeType, handlers } from "@ledgerhq/live-common/wallet-api/Exchange/server";
import type {
  ExchangeStartParamsUiRequest,
  ExchangeUiHooks,
  SwapUiRequest,
} from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import { deviceOwnership, DrawerClosedError, type ExchangeDeviceSession } from "./session";

type Dependencies = Parameters<typeof handlers>[0];
type Handler = WalletAPICustomHandlers["custom.exchange.swap"];
type ErrorHook = ExchangeUiHooks["custom.exchange.error"];

function validateSwap(request: SwapUiRequest): Error | string {
  if (typeof request.swapId !== "string" || !request.swapId.trim()) {
    return new Error("The swap has no swapId");
  }
  const missing = (["refundAddress", "payoutAddress"] as const).filter(key => !request[key]);
  if (missing.length) {
    return new MissingSwapPayloadParamaters(
      `Partner payload issue - missing ${missing.join(" and ")}`,
    );
  }
  return request.swapId;
}

export function exchangeDeviceHooks(
  store: ExchangeDeviceSession,
  fallback: ErrorHook,
): ExchangeUiHooks {
  const attempt = store.currentAttempt;
  return {
    createSwapAttempt: () => {
      store.beginAttempt();
      return exchangeDeviceHooks(store, fallback);
    },
    "custom.exchange.start": params => {
      if (!store.owns(attempt)) return params.onCancel(new DrawerClosedError());
      store.start({ ...params, continuesOnDevice: params.continuesOnDevice ?? false });
    },
    "custom.exchange.complete": ({ exchangeParams, onSuccess, onCancel }) => {
      if (!store.owns(attempt)) return onCancel(new DrawerClosedError());
      if (exchangeParams.exchangeType === ExchangeType.SWAP) {
        const swapId = validateSwap(exchangeParams);
        if (swapId instanceof Error) return onCancel(swapId);
      }
      store.confirm(
        { exchangeParams, onSuccess: operation => onSuccess(operation.hash), onCancel },
        false,
      );
    },
    "custom.exchange.swap": ({ exchangeParams, onSuccess, onCancel }) => {
      if (!store.owns(attempt)) return onCancel(new DrawerClosedError());
      const swapId = validateSwap(exchangeParams);
      if (swapId instanceof Error) {
        store.showError(swapId);
        return onCancel(swapId);
      }
      store.confirm(
        {
          exchangeParams,
          onSuccess: operation => onSuccess({ operationHash: operation.hash, swapId }),
          onCancel,
        },
        true,
      );
    },
    "custom.exchange.error": params => {
      if (!store.owns(attempt)) return params.onCancel();
      if (!store.showError(params.error ?? new Error("Unknown exchange error")))
        return fallback(params);
      params.onSuccess();
    },
    "custom.isReady": ({ onSuccess }) => onSuccess(),
  };
}

async function runLegacyExchange(
  signal: AbortSignal,
  hooks: ExchangeUiHooks,
  captureDrawerCleanup: () => () => void,
  run: (hooks: ExchangeUiHooks) => Promise<unknown>,
) {
  const release = deviceOwnership.claimLegacyExchange();
  let closeDrawer: (() => void) | undefined;
  let rejectOnAbort: (error: Error) => void;
  const cancelled = new Promise<never>((_, reject) => {
    rejectOnAbort = reject;
  });
  const abort = () => {
    release();
    closeDrawer?.();
    rejectOnAbort(new DrawerClosedError());
  };
  signal.addEventListener("abort", abort, { once: true });
  const open =
    <
      T extends {
        exchangeParams: ExchangeStartParamsUiRequest | SwapUiRequest;
        onCancel: (error: Error) => void;
      },
    >(
      hook: (params: T) => void,
    ) =>
    (params: T) => {
      if (signal.aborted) return params.onCancel(new DrawerClosedError());
      if (params.exchangeParams.exchangeType === ExchangeType.SWAP) {
        const swapId = validateSwap(params.exchangeParams);
        if (swapId instanceof Error) {
          closeDrawer?.();
          return params.onCancel(swapId);
        }
      }
      hook(params);
      closeDrawer = captureDrawerCleanup();
    };
  try {
    const pending = run({
      ...hooks,
      "custom.exchange.start": open(hooks["custom.exchange.start"]),
      "custom.exchange.complete": open(hooks["custom.exchange.complete"]),
      "custom.exchange.swap": open(hooks["custom.exchange.swap"]),
      "custom.exchange.error": params => {
        if (signal.aborted) return params.onCancel();
        hooks["custom.exchange.error"](params);
      },
    });
    return await Promise.race([pending, cancelled]);
  } finally {
    signal.removeEventListener("abort", abort);
    release();
  }
}

export function createExchangeHandlers({
  exchangeEnabled,
  captureDrawerCleanup,
  ...deps
}: Dependencies & {
  exchangeEnabled: boolean;
  captureDrawerCleanup: () => () => void;
}): WalletAPICustomHandlers {
  const legacy = handlers(deps);
  const fallback = deps.uiHooks["custom.exchange.error"];
  const bind =
    (
      method:
        | "custom.exchange.start"
        | "custom.exchange.complete"
        | "custom.exchange.swap"
        | "custom.exchange.error",
    ): Handler =>
    async (request, context, walletHandlers) => {
      if (
        !("signal" in context) ||
        !(context.signal instanceof AbortSignal) ||
        context.signal.aborted
      ) {
        throw new DrawerClosedError();
      }
      const { signal } = context;
      if (method === "custom.exchange.error") {
        deviceOwnership.assertAvailable();
        return legacy[method](request, context, walletHandlers);
      }
      const run = (uiHooks: ExchangeUiHooks) =>
        Promise.resolve(handlers({ ...deps, uiHooks })[method](request, context, walletHandlers));
      if (!exchangeEnabled)
        return runLegacyExchange(signal, deps.uiHooks, captureDrawerCleanup, run);
      const store = deviceOwnership.claimExchange(signal, deps.manifest);
      return store.run(() => run(exchangeDeviceHooks(store, fallback)));
    };
  return {
    ...legacy,
    "custom.exchange.start": bind("custom.exchange.start"),
    "custom.exchange.complete": bind("custom.exchange.complete"),
    "custom.exchange.swap": bind("custom.exchange.swap"),
    "custom.exchange.error": bind("custom.exchange.error"),
  };
}
