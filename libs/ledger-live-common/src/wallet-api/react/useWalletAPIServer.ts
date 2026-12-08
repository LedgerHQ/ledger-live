import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { useDispatch } from "react-redux";
import { WalletAPIServer } from "@ledgerhq/wallet-api-server";
import type { ServerConfig, WalletHandlers } from "@ledgerhq/wallet-api-server";
import type { RpcRequest } from "@ledgerhq/wallet-api-core";
import { first } from "rxjs/operators";
import { Subject } from "rxjs";
import { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { useFeatureFlags } from "@features/platform-feature-flags";
import type { Feature, FeatureId } from "@shared/feature-flags";
import { handlers as featureFlagsHandlers } from "../FeatureFlags";
import type { WalletAPICustomHandlers } from "../types";
import { bindUiFlowToSession, type BridgeSession } from "../bridgeSession";
import openTransportAsSubject, { BidirectionalEvent } from "../../hw/openTransportAsSubject";
import { useCurrenciesUnderFeatureFlag } from "../../modularDrawer/hooks/useCurrenciesUnderFeatureFlag";
import type { useWalletAPIServerOptions } from "./types";
import type { HandlerDeps, DeviceTransport } from "../handlers/types";
import { usePermission } from "./usePermission";
import { useSetWalletAPIAccounts } from "./useSetWalletAPIAccounts";

import { createCurrencyListHandler } from "../handlers/currencyList";
import { createAccountListHandler } from "../handlers/accountList";
import { createAccountRequestHandler } from "../handlers/accountRequest";
import { createAccountReceiveHandler } from "../handlers/accountReceive";
import { createAccountGetMaxSpendableHandler } from "../handlers/accountGetMaxSpendable";
import { createAccountGetPublicKeyHandler } from "../handlers/accountGetPublicKey";
import { createMessageSignHandler } from "../handlers/messageSign";
import { createStorageGetHandler, createStorageSetHandler } from "../handlers/storage";
import { createBitcoinSignPsbtHandler } from "../handlers/bitcoinSignPsbt";
import { createTransactionSignHandler } from "../handlers/transactionSign";
import { createTransactionSignRawHandler } from "../handlers/transactionSignRaw";
import { createTransactionSignAndBroadcastHandler } from "../handlers/transactionSignAndBroadcast";
import {
  createDeviceTransportHandler,
  createDeviceSelectHandler,
  createDeviceOpenHandler,
  createDeviceExchangeHandler,
  createDeviceCloseHandler,
} from "../handlers/device";
import {
  createBitcoinGetAddressHandler,
  createBitcoinGetAddressesHandler,
  createBitcoinGetPublicKeyHandler,
  createBitcoinGetXPubHandler,
} from "../handlers/bitcoin";
import { createExchangeStartHandler, createExchangeCompleteHandler } from "../handlers/exchange";

/** A server per bridge session: closing the session rejects its pending requests. */
class BridgeSessionWalletAPIServer extends WalletAPIServer {
  constructor(
    private readonly session: BridgeSession,
    config: ServerConfig,
    customHandlers: WalletAPICustomHandlers,
  ) {
    super(session, config, undefined, customHandlers);
  }

  protected onRequest(request: RpcRequest): Promise<unknown> {
    return this.session.cancelOnClose(super.onRequest(request));
  }
}

function useSessionUiFlow<P extends object, R>(
  session: BridgeSession,
  open: ((params: P) => R) | undefined,
): ((params: P) => R | undefined) | undefined {
  return useMemo(() => open && bindUiFlowToSession(session, open), [session, open]);
}

function useDeviceTransport(handlerDepsRef: React.RefObject<HandlerDeps | null>): DeviceTransport {
  const transportRef = useRef<Subject<BidirectionalEvent> | undefined>(undefined);

  const subscribe = useCallback((deviceId: string) => {
    transportRef.current = openTransportAsSubject({ deviceId });

    transportRef.current.subscribe({
      complete: () => {
        transportRef.current = undefined;
      },
    });
  }, []);

  const close = useCallback(() => {
    transportRef.current?.complete();
  }, []);

  const exchange = useCallback<WalletHandlers["device.exchange"]>(
    ({ apduHex }) => {
      const subject$ = transportRef.current;
      const { manifest, tracking } = handlerDepsRef.current!;

      return new Promise((resolve, reject) => {
        if (!subject$) {
          reject(new Error("No device transport"));
          return;
        }

        subject$.pipe(first(e => e.type === "device-response" || e.type === "error")).subscribe({
          next: e => {
            if (e.type === "device-response") {
              tracking.deviceExchangeSuccess(manifest);
              resolve(e.data);
              return;
            }
            if (e.type === "error") {
              tracking.deviceExchangeFail(manifest);
              reject(e.error || new Error("deviceExchange: unknown error"));
            }
          },
          error: error => {
            tracking.deviceExchangeFail(manifest);
            reject(error);
          },
        });

        subject$.next({ type: "input-frame", apduHex });
      });
    },
    [handlerDepsRef],
  );

  useEffect(() => {
    return () => {
      transportRef.current?.complete();
    };
  }, []);

  return useMemo(
    () => ({ ref: transportRef, subscribe, close, exchange }),
    [close, exchange, subscribe],
  );
}

export function useWalletAPIServer({
  accountNames,
  manifest,
  accounts,
  tracking,
  config,
  webviewHook,
  uiHook,
  customHandlers,
  bridgeSession,
}: useWalletAPIServerOptions): {
  server: WalletAPIServer;
  onLoad: () => void;
  onReload: () => void;
  onLoadError: () => void;
  widgetLoaded: boolean;
} {
  const {
    "storage.get": uiStorageGet,
    "storage.set": uiStorageSet,
    "transaction.broadcast": uiTxBroadcast,
  } = uiHook;
  const uiAccountRequest = useSessionUiFlow(bridgeSession, uiHook["account.request"]);
  const uiAccountReceive = useSessionUiFlow(bridgeSession, uiHook["account.receive"]);
  const uiAccountPublicKeyUnavailable = useSessionUiFlow(
    bridgeSession,
    uiHook["account.publicKeyUnavailable"],
  );
  const uiMessageSign = useSessionUiFlow(bridgeSession, uiHook["message.sign"]);
  const uiTxSign = useSessionUiFlow(bridgeSession, uiHook["transaction.sign"]);
  const uiTxSignRaw = useSessionUiFlow(bridgeSession, uiHook["transaction.signRaw"]);
  const uiDeviceTransport = useSessionUiFlow(bridgeSession, uiHook["device.transport"]);
  const uiDeviceSelect = useSessionUiFlow(bridgeSession, uiHook["device.select"]);
  const uiExchangeStart = useSessionUiFlow(bridgeSession, uiHook["exchange.start"]);
  const uiExchangeComplete = useSessionUiFlow(bridgeSession, uiHook["exchange.complete"]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dispatch = useDispatch<ThunkDispatch<any, any, UnknownAction>>();
  const { deactivatedCurrencyIds } = useCurrenciesUnderFeatureFlag();
  const flags = useFeatureFlags();
  const getFeature = useCallback((id: FeatureId): Feature | null => flags[id] ?? null, [flags]);
  const permission = usePermission(manifest);
  const [widgetLoaded, setWidgetLoaded] = useState(false);

  useSetWalletAPIAccounts(accounts);

  const mergedCustomHandlers = useMemo(() => {
    const featureFlagsHandlersInstance = featureFlagsHandlers({
      manifest,
      getFeature,
    });

    return {
      ...featureFlagsHandlersInstance,
      ...customHandlers,
    };
  }, [manifest, customHandlers, getFeature]);

  // A new server for each session: the effects below register its handlers, config and
  // permissions again. Config and custom handlers are kept up to date by those effects.
  const server = useMemo<WalletAPIServer>(
    () => new BridgeSessionWalletAPIServer(bridgeSession, config, mergedCustomHandlers),
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [bridgeSession],
  );

  // --- Ref-based handler deps ---
  const handlerDepsRef = useRef<HandlerDeps | null>(null);
  const device = useDeviceTransport(handlerDepsRef);

  // Sync ref on every render so handlers always read latest values
  handlerDepsRef.current = {
    accountNames,
    bridgeSession,
    manifest,
    accounts,
    tracking,
    config,
    dispatch,
    deactivatedCurrencyIds,
    webviewReload: webviewHook.reload,
    uiAccountRequest,
    uiAccountReceive,
    uiAccountPublicKeyUnavailable,
    uiMessageSign,
    uiStorageGet,
    uiStorageSet,
    uiTxSign,
    uiTxSignRaw,
    uiTxBroadcast,
    uiDeviceTransport,
    uiDeviceSelect,
    uiExchangeStart,
    uiExchangeComplete,
    device,
  };

  // --- Server config / permission syncing (true side effects) ---
  useEffect(() => {
    if (mergedCustomHandlers) {
      server.setCustomHandlers(mergedCustomHandlers);
    }
  }, [mergedCustomHandlers, server]);

  useEffect(() => {
    server.setConfig(config);
  }, [config, server]);

  useEffect(() => {
    server.setPermissions(permission);
  }, [permission, server]);

  useEffect(() => {
    tracking.load(handlerDepsRef.current!.manifest);
  }, [tracking, manifest.id]);

  // A device opened by the previous origin is not handed over to the next one. `close` is stable:
  // a manifest or tracking update (new `device`) keeps the transport of the same session.
  const { close: closeDevice } = device;
  useEffect(() => () => closeDevice(), [closeDevice, server]);

  // --- Register all handlers once per server ---
  useEffect(() => {
    const getDeps = () => handlerDepsRef.current!;

    server.setHandler("currency.list", createCurrencyListHandler(getDeps));
    server.setHandler("account.list", createAccountListHandler(getDeps));
    server.setHandler("account.request", createAccountRequestHandler(getDeps));
    server.setHandler("account.receive", createAccountReceiveHandler(getDeps));
    server.setHandler("message.sign", createMessageSignHandler(getDeps));
    server.setHandler("storage.get", createStorageGetHandler(getDeps));
    server.setHandler("storage.set", createStorageSetHandler(getDeps));
    server.setHandler("bitcoin.signPsbt", createBitcoinSignPsbtHandler(getDeps));
    server.setHandler("transaction.sign", createTransactionSignHandler(getDeps));
    server.setHandler("transaction.signRaw", createTransactionSignRawHandler(getDeps));
    server.setHandler(
      "transaction.signAndBroadcast",
      createTransactionSignAndBroadcastHandler(getDeps),
    );
    server.setHandler("device.transport", createDeviceTransportHandler(getDeps));
    server.setHandler("device.select", createDeviceSelectHandler(getDeps));
    server.setHandler("device.open", createDeviceOpenHandler(getDeps));
    server.setHandler("device.exchange", createDeviceExchangeHandler(getDeps));
    server.setHandler("device.close", createDeviceCloseHandler(getDeps));
    server.setHandler("bitcoin.getAddress", createBitcoinGetAddressHandler(getDeps));
    server.setHandler("bitcoin.getAddresses", createBitcoinGetAddressesHandler(getDeps));
    server.setHandler("bitcoin.getPublicKey", createBitcoinGetPublicKeyHandler(getDeps));
    server.setHandler("account.getMaxSpendable", createAccountGetMaxSpendableHandler(getDeps));
    server.setHandler("account.getPublicKey", createAccountGetPublicKeyHandler(getDeps));
    server.setHandler("bitcoin.getXPub", createBitcoinGetXPubHandler(getDeps));
    server.setHandler("exchange.start", createExchangeStartHandler(getDeps));
    server.setHandler("exchange.complete", createExchangeCompleteHandler(getDeps));
  }, [server]);

  // The session receives messages once every handler above is registered, and once the hooks the
  // host calls after this one (e.g. `useDappLogic` and its websocket) have run their effects for
  // this session: the microtask runs after every effect of the current commit.
  useEffect(() => {
    let isCurrent = true;
    queueMicrotask(() => {
      if (isCurrent) bridgeSession.activate();
    });
    return () => {
      isCurrent = false;
    };
  }, [bridgeSession, server]);

  // --- Callbacks (read from ref for stability) ---
  const onLoad = useCallback(() => {
    const { tracking: t, manifest: m } = handlerDepsRef.current!;
    t.loadSuccess(m);
    setWidgetLoaded(true);
  }, []);

  const onReload = useCallback(() => {
    const { tracking: t, manifest: m, webviewReload } = handlerDepsRef.current!;
    t.reload(m);
    setWidgetLoaded(false);
    webviewReload();
  }, []);

  const onLoadError = useCallback(() => {
    const { tracking: t, manifest: m } = handlerDepsRef.current!;
    t.loadFail(m);
  }, []);

  return {
    widgetLoaded,
    onLoad,
    onReload,
    onLoadError,
    server,
  };
}
