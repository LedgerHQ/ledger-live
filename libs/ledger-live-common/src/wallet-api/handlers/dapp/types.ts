import type { RefObject } from "react";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { AppManifest } from "../../types";
import type { TrackingAPI } from "../../tracking";
import type { UiHook } from "../types";
import type { SmartWebsocket } from "../../SmartWebsocket";
import type { BridgeSession } from "../../bridgeSession";
import type { DappNetwork } from "../../logic/dapp/evm/types";

export type MessageId = number | string | null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface JsonRpcRequestMessage<TParams = any> {
  jsonrpc: "2.0";
  id?: MessageId;
  method: string;
  params?: TParams;
}

export type SetCurrentAccount = (account: AccountLike) => void;
export type SetCurrentAccountHist = (id: string, account: AccountLike) => void;

export interface DappMessageDeps {
  manifest: AppManifest;
  accounts: AccountLike[];
  currentAccount: AccountLike | null;
  currentParentAccount: Account | undefined;
  currentNetwork: DappNetwork | undefined;
  postMessage: (message: string) => void;
  tracking: TrackingAPI;
  uiHook: UiHook;
  setCurrentAccount: SetCurrentAccount;
  setCurrentAccountHist: SetCurrentAccountHist;
  mevProtected?: boolean;
  referrer?: string;
  session?: BridgeSession;
  wsRef: RefObject<SmartWebsocket | undefined>;
}

export interface DappMessageContext {
  manifest: AppManifest;
  accounts: AccountLike[];
  currentAccount: AccountLike;
  signerAccount: Account;
  currentNetwork: DappNetwork | undefined;
  postMessage: (message: string) => void;
  tracking: TrackingAPI;
  uiHook: UiHook;
  setCurrentAccount: SetCurrentAccount;
  setCurrentAccountHist: SetCurrentAccountHist;
  mevProtected?: boolean;
  referrer?: string;
  session?: BridgeSession;
  wsRef: RefObject<SmartWebsocket | undefined>;
}

export type DappMessageHandler = (
  context: DappMessageContext,
  data: unknown,
) => void | Promise<void>;

export type DappHandlerRegistry = Partial<Record<string, DappMessageHandler>>;
