import { StackActions, useNavigation } from "@react-navigation/native";
import { useLedgerSyncErrorRecovery } from "@features/platform-ledger-sync";
import { NavigatorName, ScreenName } from "~/const";
import { useKeyRingClient } from "./useKeyRingClient";

export const useLifeCycle = () => {
  const client = useKeyRingClient();
  const navigation = useNavigation();

  return useLedgerSyncErrorRecovery({
    client,
    onReset: () => {
      const routeName = NavigatorName.WalletSync;
      const screen = ScreenName.WalletSyncActivationInit;
      navigation.dispatch(StackActions.replace(routeName, { screen }));
    },
    resetOnUnresolvedMembers: true,
  });
};
