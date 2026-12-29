import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { track } from "@shared/analytics";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Account } from "@ledgerhq/types-live";
import type { ZcashAccount } from "@ledgerhq/coin-zcash/types";
import { isZcashCurrencyId } from "@ledgerhq/live-common/bridge/zcashRouting";
import { useTranslation } from "~/context/Locale";
import { useDispatch, useSelector } from "~/context/hooks";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { lastConnectedDeviceSelector } from "~/reducers/settings";
import { NavigatorName, ScreenName } from "~/const";
import { useZcashShieldedMobileEnabled } from "~/hooks/useZcashShieldedMobileEnabled";

export function useActivationEntryViewModel({ account }: Readonly<{ account: Account }>) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const flagEnabled = useZcashShieldedMobileEnabled();
  const dispatch = useDispatch();
  const lastConnectedDevice = useSelector(lastConnectedDeviceSelector);

  const privateInfo = (account as ZcashAccount).privateInfo;
  const notActivated = (privateInfo?.syncState ?? "disabled") === "disabled";
  // "Later" on the confirmation step leaves this state, which sync skips until the user starts it.
  const deferred =
    !!privateInfo?.ufvk && privateInfo.syncState === "stopped" && !privateInfo.lastSyncError;
  const eligible =
    flagEnabled && account.type === "Account" && isZcashCurrencyId(account.currency.id);
  const visible =
    eligible &&
    (deferred || (notActivated && lastConnectedDevice?.modelId !== DeviceModelId.nanoS));

  const onStartSync = useCallback(() => {
    dispatch(
      updateAccountWithUpdater({
        accountId: account.id,
        updater: current => ({
          ...current,
          privateInfo: { ...(current as ZcashAccount).privateInfo, syncState: "ready" },
        }),
      }),
    );
  }, [dispatch, account.id]);

  const onActivate = useCallback(() => {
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

  return deferred
    ? { visible, label: t("zcash.activation.entry.startSync"), onPress: onStartSync }
    : { visible, label: t("zcash.activation.entry.button"), onPress: onActivate };
}

export type ActivationEntryViewModel = ReturnType<typeof useActivationEntryViewModel>;
