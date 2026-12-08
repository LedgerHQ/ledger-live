import { useMemo, useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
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

function useDeviceTransport(): DeviceTransport {
  const transportRef = useRef<Subject<BidirectionalEvent> | undefined>(undefined);

  const subscribe = useCallback((deviceId: string) => {
    transportRef.current = openTransportAsSubject({ deviceId });

    transportRef.current.subscribe({
      complete: () => {
        transportRef.current = undefined;
      },
      error: () => {
        transportRef.current = undefined;
      },
    });
  }, []);

  const close = useCallback(() => {
    transportRef.current?.complete();
  }, []);

  const exchange = useCallback<WalletHandlers["device.exchange"]>(({ apduHex }) => {
    const subject$ = transportRef.current;

    return new Promise((resolve, reject) => {
      if (!subject$) {
        reject(new Error("No device transport"));
        return;
      }

      subject$.pipe(first(e => e.type === "device-response" || e.type === "error")).subscribe({
        next: e => {
          if (e.type === "device-response") {
            resolve(e.data);
            return;
          }
          if (e.type === "error") {
            reject(e.error || new Error("deviceExchange: unknown error"));
          }
        },
        error: reject,
      });

      subject$.next({ type: "input-frame", apduHex });
    });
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

  const device = useDeviceTransport();

  const deps: HandlerDeps = {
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

  const handlerDepsRef = useRef<HandlerDeps>(deps);
  useLayoutEffect(() => {
    handlerDepsRef.current = deps;
  });

  useEffect(() => {
    server.setCustomHandlers(mergedCustomHandlers);
  }, [mergedCustomHandlers, server]);

  useEffect(() => {
    server.setConfig(config);
  }, [config, server]);

  useEffect(() => {
    server.setPermissions(permission);
  }, [permission, server]);

  useEffect(() => {
    tracking.load(handlerDepsRef.current.manifest);
  }, [tracking, manifest.id]);

  // A device opened by the previous origin is not handed over to the next one. `close` is stable:
  // a manifest or tracking update (new `device`) keeps the transport of the same session.
  const { close: closeDevice } = device;
  useEffect(() => () => closeDevice(), [closeDevice, server]);

  const hasUiAccountRequest = Boolean(uiAccountRequest);
  const hasUiAccountReceive = Boolean(uiAccountReceive);
  const hasUiMessageSign = Boolean(uiMessageSign);
  const hasUiStorageGet = Boolean(uiStorageGet);
  const hasUiStorageSet = Boolean(uiStorageSet);
  const hasUiTxSign = Boolean(uiTxSign);
  const hasUiTxSignRaw = Boolean(uiTxSignRaw);
  const hasUiDeviceTransport = Boolean(uiDeviceTransport);
  const hasUiDeviceSelect = Boolean(uiDeviceSelect);
  const hasUiExchangeStart = Boolean(uiExchangeStart);
  const hasUiExchangeComplete = Boolean(uiExchangeComplete);

  useEffect(() => {
    const getDeps = () => handlerDepsRef.current;

    server.setHandler("currency.list", createCurrencyListHandler(getDeps));
    server.setHandler("account.list", createAccountListHandler(getDeps));
    if (hasUiAccountRequest) {
      server.setHandler("account.request", createAccountRequestHandler(getDeps));
    }
    if (hasUiAccountReceive) {
      server.setHandler("account.receive", createAccountReceiveHandler(getDeps));
    }
    if (hasUiMessageSign) {
      server.setHandler("message.sign", createMessageSignHandler(getDeps));
    }
    if (hasUiStorageGet) {
      server.setHandler("storage.get", createStorageGetHandler(getDeps));
    }
    if (hasUiStorageSet) {
      server.setHandler("storage.set", createStorageSetHandler(getDeps));
    }
    if (hasUiTxSignRaw) {
      server.setHandler("bitcoin.signPsbt", createBitcoinSignPsbtHandler(getDeps));
    }
    if (hasUiTxSign) {
      server.setHandler("transaction.sign", createTransactionSignHandler(getDeps));
    }
    if (hasUiTxSignRaw) {
      server.setHandler("transaction.signRaw", createTransactionSignRawHandler(getDeps));
    }
    if (hasUiTxSign) {
      server.setHandler(
        "transaction.signAndBroadcast",
        createTransactionSignAndBroadcastHandler(getDeps),
      );
    }
    if (hasUiDeviceTransport) {
      server.setHandler("device.transport", createDeviceTransportHandler(getDeps));
    }
    if (hasUiDeviceSelect) {
      server.setHandler("device.select", createDeviceSelectHandler(getDeps));
    }
    server.setHandler("device.open", createDeviceOpenHandler(getDeps));
    server.setHandler("device.exchange", createDeviceExchangeHandler(getDeps));
    server.setHandler("device.close", createDeviceCloseHandler(getDeps));
    server.setHandler("bitcoin.getAddress", createBitcoinGetAddressHandler(getDeps));
    server.setHandler("bitcoin.getAddresses", createBitcoinGetAddressesHandler(getDeps));
    server.setHandler("bitcoin.getPublicKey", createBitcoinGetPublicKeyHandler(getDeps));
    server.setHandler("account.getMaxSpendable", createAccountGetMaxSpendableHandler(getDeps));
    server.setHandler("account.getPublicKey", createAccountGetPublicKeyHandler(getDeps));
    server.setHandler("bitcoin.getXPub", createBitcoinGetXPubHandler(getDeps));
    if (hasUiExchangeStart) {
      server.setHandler("exchange.start", createExchangeStartHandler(getDeps));
    }
    if (hasUiExchangeComplete) {
      server.setHandler("exchange.complete", createExchangeCompleteHandler(getDeps));
    }
  }, [
    server,
    hasUiAccountRequest,
    hasUiAccountReceive,
    hasUiMessageSign,
    hasUiStorageGet,
    hasUiStorageSet,
    hasUiTxSign,
    hasUiTxSignRaw,
    hasUiDeviceTransport,
    hasUiDeviceSelect,
    hasUiExchangeStart,
    hasUiExchangeComplete,
  ]);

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

  const onLoad = useCallback(() => {
    const { tracking: t, manifest: m } = handlerDepsRef.current;
    t.loadSuccess(m);
    setWidgetLoaded(true);
  }, []);

  const onReload = useCallback(() => {
    const { tracking: t, manifest: m, webviewReload } = handlerDepsRef.current;
    t.reload(m);
    setWidgetLoaded(false);
    webviewReload();
  }, []);

  const onLoadError = useCallback(() => {
    const { tracking: t, manifest: m } = handlerDepsRef.current;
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
