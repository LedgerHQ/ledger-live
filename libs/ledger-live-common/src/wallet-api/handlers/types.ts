import type { RefObject } from "react";
import type {
  Account,
  AccountLike,
  AnyMessage,
  Operation,
  SignedOperation,
} from "@ledgerhq/types-live";
import type { WalletHandlers, ServerConfig } from "@ledgerhq/wallet-api-server";
import type { AccountNamesState } from "@domain/entity-account-name";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import type { Subject } from "rxjs";
import type { AppManifest } from "../types";
import type { BridgeSession } from "../bridgeSession";
import type { CompleteExchangeUiRequest } from "../logic/exchange";
import type { ModularDrawerConfiguration } from "../ModularDrawer/types";
import type { AppResult } from "../../hw/actions/app";
import type { Transaction } from "../../coin-modules/transaction-types";
import type { TrackingAPI } from "../tracking";
import type { BidirectionalEvent } from "../../hw/openTransportAsSubject";

export interface UiHook {
  "account.request": (params: {
    currencyIds?: string[];
    areCurrenciesFiltered?: boolean;
    useCase?: string;
    uiUseCase?: string;
    drawerConfiguration?: ModularDrawerConfiguration;
    onSuccess: (account: AccountLike, parentAccount: Account | undefined) => void;
    onCancel: () => void;
  }) => void;
  "account.receive": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    accountAddress: string;
    onSuccess: (address: string) => void;
    onCancel: () => void;
    onError: (error: Error) => void;
  }) => void;
  // account.getPublicKey has no usable public key (e.g. a Tezos account that must be re-added).
  // The RPC still rejects; this only surfaces a native message to the user.
  "account.publicKeyUnavailable": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
  }) => void;
  "message.sign": (params: {
    account: AccountLike;
    message: AnyMessage;
    options: Parameters<WalletHandlers["message.sign"]>[0]["options"];
    /** Lets the Live App cancel the request through `custom.signature.cancel`. */
    requestGroupId?: string;
    onSuccess: (signature: string) => void;
    onError: (error: Error) => void;
    onCancel: () => void;
  }) => void;
  "storage.get": WalletHandlers["storage.get"];
  "storage.set": WalletHandlers["storage.set"];
  "transaction.signRaw": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    transaction: string;
    broadcast?: boolean;
    options: Parameters<WalletHandlers["transaction.sign"]>[0]["options"];
    /** Lets the Live App cancel the request through `custom.signature.cancel`. */
    requestGroupId?: string;
    onSuccess: (signedOperation: SignedOperation) => void;
    onError: (error: Error) => void;
  }) => void;
  "transaction.sign": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    signFlowInfos: {
      canEditFees: boolean;
      hasFeesProvided: boolean;
      liveTx: Partial<Transaction>;
    };
    options: Parameters<WalletHandlers["transaction.sign"]>[0]["options"];
    /** Lets the Live App cancel the request through `custom.signature.cancel`. */
    requestGroupId?: string;
    onSuccess: (signedOperation: SignedOperation) => void;
    onError: (error: Error) => void;
  }) => void | Promise<void>;
  "transaction.broadcast": (
    account: AccountLike,
    parentAccount: Account | undefined,
    mainAccount: Account,
    optimisticOperation: Operation,
  ) => void;
  /**
   * Opens a device transport for the wallet app.
   * When `allowManager` is true, the platform leaves the device on the
   * Manager screen and the subscribed transport can be used to issue
   * Manager APDUs. In that mode `appName` is ignored and `onSuccess` is
   * called with the BOLOS dashboard's app-and-version (name: "BOLOS",
   * version: firmware version, flags: SE flags), matching what
   * `getAppAndVersion` would return on a device sitting at Manager.
   */
  "device.transport": (params: {
    appName: string | undefined;
    allowManager?: boolean;
    onSuccess: (result: AppResult) => void;
    onCancel: () => void;
  }) => void;
  /**
   * See `device.transport` for the `allowManager` semantics.
   */
  "device.select": (params: {
    appName: string | undefined;
    allowManager?: boolean;
    onSuccess: (result: AppResult) => void;
    onCancel: () => void;
  }) => void;
  "exchange.start": (params: {
    exchangeType: "SWAP" | "FUND" | "SELL" | "SWAP_NG" | "SELL_NG" | "FUND_NG";
    onSuccess: (nonce: string) => void;
    onCancel: (error: Error) => void;
  }) => void;
  "exchange.complete": (params: {
    exchangeParams: CompleteExchangeUiRequest;
    onSuccess: (hash: string) => void;
    onCancel: (error: Error) => void;
  }) => void;
}

export enum ExchangeType {
  SWAP = 0x00,
  SELL = 0x01,
  FUND = 0x02,
  SWAP_NG = 0x03,
  SELL_NG = 0x04,
  FUND_NG = 0x05,
}

export interface DeviceTransport {
  ref: RefObject<Subject<BidirectionalEvent> | undefined>;
  subscribe: (deviceId: string) => void;
  close: () => void;
  exchange: WalletHandlers["device.exchange"];
}

export interface HandlerDeps {
  accountNames: AccountNamesState;
  bridgeSession: BridgeSession;
  manifest: AppManifest;
  accounts: AccountLike[];
  tracking: TrackingAPI;
  config: ServerConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dispatch: ThunkDispatch<any, any, UnknownAction>;
  deactivatedCurrencyIds: Set<string>;
  webviewReload: () => void;
  uiAccountRequest?: UiHook["account.request"];
  uiAccountReceive?: UiHook["account.receive"];
  uiAccountPublicKeyUnavailable?: UiHook["account.publicKeyUnavailable"];
  uiMessageSign?: UiHook["message.sign"];
  uiStorageGet?: UiHook["storage.get"];
  uiStorageSet?: UiHook["storage.set"];
  uiTxSign?: UiHook["transaction.sign"];
  uiTxSignRaw?: UiHook["transaction.signRaw"];
  uiTxBroadcast?: UiHook["transaction.broadcast"];
  uiDeviceTransport?: UiHook["device.transport"];
  uiDeviceSelect?: UiHook["device.select"];
  uiExchangeStart?: UiHook["exchange.start"];
  uiExchangeComplete?: UiHook["exchange.complete"];
  device: DeviceTransport;
}
