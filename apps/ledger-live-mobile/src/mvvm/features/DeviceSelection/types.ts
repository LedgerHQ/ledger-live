import { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { NavigatorScreenParams } from "@react-navigation/core";
import { NavigatorName, ScreenName } from "~/const";
import {
  AddAccountContextType,
  NetworkBasedAddAccountNavigator,
} from "../Accounts/screens/AddAccount/types";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";

type CommonParams = {
  context?: AddAccountContextType;
  onSuccess?: (res?: { scannedAccounts: Account[]; selected: Account[] }) => void;
  onCloseNavigation?: () => void;
  navigationDepth?: number;
  sourceScreenName?: string;
};

export type SelectDeviceRouteParams = CommonParams & {
  accountId?: AnyAccountId;
  parentId?: AccountId;
  currency: CryptoCurrency;
  inline?: boolean;
  analyticsPropertyFlow?: string;
  createTokenAccount?: boolean;
  /** Selecting a device opens Add Account on the executor. */
  addAccountOnExecutor?: boolean;
};

export type DeviceSelectionNavigatorParamsList = {
  [ScreenName.SelectDevice]: SelectDeviceRouteParams;
  [NavigatorName.AddAccounts]?: Partial<NavigatorScreenParams<NetworkBasedAddAccountNavigator>>;
};

export type DeviceSelectionNavigationProps =
  StackNavigatorProps<DeviceSelectionNavigatorParamsList>;
