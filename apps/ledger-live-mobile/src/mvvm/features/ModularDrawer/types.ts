import { AccountLike, Account } from "@ledgerhq/types-live";
import { EnhancedModularDrawerConfiguration } from "@ledgerhq/live-common/wallet-api/ModularDrawer/types";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AssetCategory } from "@domain/api-aggregated-assets";

export enum ModularDrawerStep {
  Asset = "Asset",
  Network = "Network",
  Account = "Account",
}

export type DisabledItemExplanation = Readonly<{
  title: string;
  content: string;
}>;

export type DisabledItemsExplanation = Readonly<{
  asset: (assetName: string) => DisabledItemExplanation;
  network: (networkName: string, assetName: string) => DisabledItemExplanation;
  onPress: (explanation: DisabledItemExplanation) => void;
}>;

export const MODULAR_DRAWER_KEY = "modularDrawer";
export const PAY_ACCOUNT_UI_USE_CASE = "pay";

export type ModularDrawerCompletionMode = "currency";
export type ModularDrawerPresentation = "drawer" | "embedded";

export type DrawerExtras = {
  assetsConfiguration?: EnhancedModularDrawerConfiguration["assets"];
  networksConfiguration?: EnhancedModularDrawerConfiguration["networks"];
};

export type DrawerBaseParams = {
  currencies?: string[];
  categories?: AssetCategory[];
  enableAccountSelection?: boolean;
  flow?: string;
  source?: string;
  areCurrenciesFiltered?: boolean;
  selectableNetworkIds?: string[];
  useCase?: string;
  uiUseCase?: string;
};

export type AccountAssetSelection = Readonly<{
  accountId: string;
  parentId?: string;
  currency: CryptoOrTokenCurrency;
}>;

type AccountOrDeviceDrawerCompletion = {
  completionMode?: never;
  presentation?: "drawer";
  onCurrencySelected?: never;
} & (
  | {
      onAccountSelected?: (account: AccountLike, parentAccount?: Account) => void;
      onAccountAssetSelected?: never;
    }
  | {
      onAccountAssetSelected: (selection: AccountAssetSelection) => void;
      onAccountSelected?: never;
    }
);

type CurrencyDrawerCompletion = {
  completionMode: "currency";
  presentation?: ModularDrawerPresentation;
  onAccountSelected?: never;
  onAccountAssetSelected?: never;
  onCurrencySelected: (currency: CryptoOrTokenCurrency | null) => void;
};

export type DrawerParams<TExtras extends object = DrawerExtras> = DrawerBaseParams &
  (AccountOrDeviceDrawerCompletion | CurrencyDrawerCompletion) & {
    onCancel?: () => void;
  } & TExtras;

type AccountOrDeviceDrawerRemoteCompletion = {
  callbackId?: string;
  completionMode?: never;
  presentation?: "drawer";
};

type CurrencyDrawerRemoteCompletion = {
  callbackId?: string;
  completionMode: "currency";
  presentation?: ModularDrawerPresentation;
};

export type DrawerRemoteParams<TExtras extends object = DrawerExtras> = DrawerBaseParams &
  (AccountOrDeviceDrawerRemoteCompletion | CurrencyDrawerRemoteCompletion) & {
    cancelCallbackId?: string;
  } & TExtras;
