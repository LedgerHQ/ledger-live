import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { remoteAccountsSynced } from "@domain/entity-account";
import { track } from "@shared/analytics";
import { resetTrustchainStore } from "@ledgerhq/ledger-key-ring-protocol/store";
import { useDispatch } from "~/context/hooks";
import { ErrorType } from "./type.hooks";
import { StackActions, useNavigation } from "@react-navigation/native";
import { AnalyticsEvents } from "LLM/features/WalletSync/Analytics/enums";
import { useTrustchainSdk } from "./useTrustchainSdk";
import { useRestoreTrustchain } from "./useRestoreTrustchain";
import { NavigatorName, ScreenName } from "~/const";

export const useLifeCycle = () => {
  const dispatch = useDispatch();
  const sdk = useTrustchainSdk();
  const { refetch: restoreTrustchain } = useRestoreTrustchain();
  const navigation = useNavigation();

  function reset() {
    dispatch(resetTrustchainStore());
    dispatch(remoteAccountsSynced([]));
    dispatch(walletSyncUpdate({ data: null, version: 0 }));
    track(AnalyticsEvents.LedgerSyncDeactivated);
    const routeName = NavigatorName.WalletSync;
    const screen = ScreenName.WalletSyncActivationInit;
    navigation.dispatch(StackActions.replace(routeName, { screen }));
    sdk.invalidateJwt();
  }

  const includesErrorActions: { [key: string]: () => void } = {
    [ErrorType.NO_TRUSTCHAIN]: () => reset(),
    [ErrorType.NULL]: () => reset(),
  };

  function handleError(error: Error) {
    if (error?.name === "TrustchainEjected") reset();
    if (error?.name === "TrustchainNotAllowed") reset();

    if (error?.name === "TrustchainOutdated") restoreTrustchain();

    const errorToHandle = Object.entries(includesErrorActions).find(([err, _action]) =>
      error.message.includes(err),
    );

    if (errorToHandle) errorToHandle[1]();
  }

  return {
    handleError,
  };
};
