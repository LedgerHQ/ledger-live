import { NavigatorScreenParams } from "@react-navigation/native";
import type { Device as DmkDevice } from "@ledgerhq/live-dmk-shared";
import type { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { Device } from "@ledgerhq/types-devices";
import { DeviceInfo } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";
import { OnboardingNavigatorParamList } from "./OnboardingNavigator";
import { BuyDeviceNavigatorParamList } from "./BuyDeviceNavigator";
import { PasswordAddFlowParamList } from "./PasswordAddFlowNavigator";
import { PasswordModifyFlowParamList } from "./PasswordModifyFlowNavigator";
import { SyncOnboardingStackParamList } from "./SyncOnboardingNavigator";
import { WalletSyncNavigatorStackParamList } from "./WalletSyncNavigator";
import { ReceiveFundsStackParamList } from "./ReceiveFundsNavigator";
import { DeviceSelectionNavigatorParamsList } from "LLM/features/DeviceSelection/types";
import { AddAccountsNavigatorParamList } from "./AddAccountsNavigator";
import { CommonAddAccountNavigatorParamsList } from "./BaseNavigator";
import { AccountSettingsNavigatorParamList } from "./AccountSettingsNavigator";

export type BaseOnboardingNavigatorParamList = {
  [NavigatorName.Onboarding]: NavigatorScreenParams<OnboardingNavigatorParamList>;
  [NavigatorName.BuyDevice]: NavigatorScreenParams<BuyDeviceNavigatorParamList> | undefined;
  [NavigatorName.ReceiveFunds]: NavigatorScreenParams<ReceiveFundsStackParamList> | undefined;
  [ScreenName.EditDeviceName]: {
    device: Device;
    deviceName: string;
    deviceInfo: DeviceInfo;
    onNameChange(name: string): void;
  };
  [ScreenName.OsUpdate]: {
    device: DmkDevice;
    mode?: OsUpdateFlowMode;
  };
  [NavigatorName.PasswordAddFlow]: NavigatorScreenParams<PasswordAddFlowParamList>;
  [NavigatorName.PasswordModifyFlow]: NavigatorScreenParams<PasswordModifyFlowParamList>;
  [NavigatorName.SyncOnboarding]: NavigatorScreenParams<SyncOnboardingStackParamList>;
  [NavigatorName.WalletSync]: NavigatorScreenParams<WalletSyncNavigatorStackParamList>;
  [NavigatorName.AccountSettings]: NavigatorScreenParams<AccountSettingsNavigatorParamList>;
  [NavigatorName.DeviceSelection]?: Partial<
    NavigatorScreenParams<DeviceSelectionNavigatorParamsList>
  >;
  [NavigatorName.AddAccounts]?: Partial<NavigatorScreenParams<AddAccountsNavigatorParamList>> &
    CommonAddAccountNavigatorParamsList;
};
