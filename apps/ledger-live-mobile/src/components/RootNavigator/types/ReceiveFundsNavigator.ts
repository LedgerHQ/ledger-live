import { Currency } from "@domain/entity-currency";
import { Device, DeviceModelId } from "@ledgerhq/types-devices";
import { AccountLike, AccountId, AnyAccountId } from "@ledgerhq/types-live";
import { NavigatorScreenParams } from "@react-navigation/native";
import type { NavigatorName, ScreenName } from "~/const";
import { DeviceSelectionNavigatorParamsList } from "LLM/features/DeviceSelection/types";

export type ReceiveFundsStackParamList = {
  [ScreenName.ReceiveProvider]: {
    manifestId: string;
    fromMenu?: boolean;
    noahAuth?: "createAccount" | "logIn";
  };
  [ScreenName.ReceiveConnectDevice]: {
    account?: AccountLike;
    accountId: AnyAccountId;
    parentId?: AccountId;
    notSkippable?: boolean;
    title?: string;
    appName?: string;
    onSuccess?: () => void;
    onError?: () => void;
  };
  [ScreenName.ReceiveVerifyAddress]: {
    account?: AccountLike;
    accountId: AnyAccountId;
    parentId?: AccountId;
    modelId: DeviceModelId;
    wired: boolean;
    device?: Device;
    currency?: Currency;
    createTokenAccount?: boolean;
    onSuccess?: (address?: string) => void;
    onError?: () => void;
  };
  [ScreenName.ReceiveConfirmation]: {
    account?: AccountLike;
    accountId: AnyAccountId;
    parentId?: AccountId;
    modelId?: DeviceModelId;
    verified?: boolean;
    wired?: boolean;
    device?: Device;
    currency?: Currency;
    createTokenAccount?: boolean;
    onSuccess?: (_?: string) => void;
    onError?: () => void;
    fromMenu?: boolean;
    hideBackButton?: boolean;
  };
  [NavigatorName.DeviceSelection]?: Partial<
    NavigatorScreenParams<DeviceSelectionNavigatorParamsList>
  >;
};
