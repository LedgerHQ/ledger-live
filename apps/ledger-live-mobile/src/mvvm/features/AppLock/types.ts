import type { ScreenName } from "~/const";
import type { PasswordAddFlowParamList } from "~/components/RootNavigator/types/PasswordAddFlowNavigator";
import type { PasswordModifyFlowParamList } from "~/components/RootNavigator/types/PasswordModifyFlowNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";

export type ProtectionSource = "settings" | "card";

export type PasswordAddFlowNavigatorProps = StackNavigatorProps<
  PasswordAddFlowParamList,
  ScreenName.PasswordAdd | ScreenName.ConfirmPassword
>;

export type PasswordModifyFlowNavigatorProps = StackNavigatorProps<
  PasswordModifyFlowParamList,
  ScreenName.PasswordRemove
>;

/** `tracksPress: false` leaves the press event of an App lock row to the caller. */
export type AppLockRowOptions = Readonly<{ tracksPress?: boolean }>;
