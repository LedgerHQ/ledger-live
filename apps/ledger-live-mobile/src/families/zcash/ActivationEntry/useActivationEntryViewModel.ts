import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { track } from "@shared/analytics";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Account } from "@ledgerhq/types-live";
import type { ZcashAccount } from "@ledgerhq/coin-zcash/types";
import { isZcashCurrencyId } from "@ledgerhq/live-common/bridge/zcashRouting";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { lastConnectedDeviceSelector } from "~/reducers/settings";
import { NavigatorName, ScreenName } from "~/const";
import { useZcashShieldedMobileEnabled } from "~/hooks/useZcashShieldedMobileEnabled";

export function useActivationEntryViewModel({ account }: Readonly<{ account: Account }>) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const flagEnabled = useZcashShieldedMobileEnabled();
  const lastConnectedDevice = useSelector(lastConnectedDeviceSelector);

  const notActivated =
    ((account as ZcashAccount).privateInfo?.syncState ?? "disabled") === "disabled";
  const visible =
    flagEnabled &&
    account.type === "Account" &&
    isZcashCurrencyId(account.currency.id) &&
    notActivated &&
    lastConnectedDevice?.modelId !== DeviceModelId.nanoS;

  const onPress = useCallback(() => {
    track("button_clicked2", {
      button: "Enable private balance",
      page: "Page Account",
      flow: "exportUfvk",
      currency: "zcash",
    });
    // The flow is a root-level navigator; the typed param list lives with the generic navigator.
    (navigation.navigate as (name: string, params: object) => void)(
      NavigatorName.ZcashActivationFlow,
      { screen: ScreenName.ZcashActivationBirthday, params: { accountId: account.id } },
    );
  }, [navigation, account.id]);

  return { visible, label: t("zcash.activation.entry.button"), onPress };
}

export type ActivationEntryViewModel = ReturnType<typeof useActivationEntryViewModel>;
