import { useCallback, useMemo } from "react";
import { useSelector, useDispatch } from "LLD/hooks/redux";
import { matchPath, useLocation, useNavigate, type Location } from "react-router";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import { returnToDeviceSetup } from "~/renderer/screens/recover/returnToDeviceSetup";
import { useFeature } from "@features/platform-feature-flags";

import { accountsSelector } from "~/renderer/reducers/accounts";
import { hasCompletedOnboardingSelector } from "~/renderer/reducers/settings";
import { walletSyncFakedSelector } from "~/renderer/reducers/walletSync";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { setTrackingSource } from "@shared/analytics";
import { closeAllModal } from "~/renderer/actions/modals";
import { closeDialog as closeModularDialog } from "~/renderer/reducers/modularDialog";
import { closeSendFlowDialog } from "~/renderer/reducers/sendFlow";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useNavigateToPostOnboardingHubCallback } from "~/renderer/components/PostOnboardingHub/logic/useNavigateToPostOnboardingHubCallback";
import { usePostOnboardingDeeplinkHandler } from "@ledgerhq/live-common/postOnboarding/hooks/index";
import { useRedirectToPostOnboardingCallback } from "../useAutoRedirectToPostOnboarding";
import { useOpenAssetFlow } from "LLD/features/ModularDialog/hooks/useOpenAssetFlow";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { useOpenSendFlow } from "LLD/features/Send/hooks/useOpenSendFlow";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLiveAppManifest } from "@ledgerhq/live-common/wallet-api/useLiveAppManifest";
import { PREDICTIONS_LIVE_APP_ID } from "@features/platform-predictions";

import { trackDeeplinkingEvent } from "./utils";
import { parseDeepLink, createRoute } from "./parseDeepLink";
import { executeHandler } from "./registry";
import { DeeplinkHandlerContext, NavigateFn } from "./types";
import { ACCOUNTS_SIDEBAR_PATH } from "LLD/components/SideBar/utils";

export function useDeepLinkHandler() {
  const dispatch = useDispatch();
  const accounts = useSelector(accountsSelector);
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const hasLedgerSyncTrustchain = useSelector(selectIsLedgerSyncActive);
  const isLedgerSyncFaked = useSelector(walletSyncFakedSelector);
  const location: Location<RecoverState | null> = useLocation();
  const routerNavigate = useNavigate();

  const navigateToHome = useCallback(() => routerNavigate("/"), [routerNavigate]);
  const navigateToPostOnboardingHub = useNavigateToPostOnboardingHubCallback();
  const postOnboardingDeeplinkHandler = usePostOnboardingDeeplinkHandler(
    navigateToHome,
    navigateToPostOnboardingHub,
  );
  const tryRedirectToPostOnboardingOrRecover = useRedirectToPostOnboardingCallback();

  const { openAddAccountFlow, openAssetFlow } = useOpenAssetFlow(
    { location: ModularDrawerLocation.ADD_ACCOUNT },
    "deeplink",
  );
  const openSendFlow = useOpenSendFlow();
  const recoverFF = useFeature("protectServicesDesktop");
  const recoverAppId = recoverFF?.params?.protectId;
  const lwdProductTour = useFeature("lwdProductTour");
  const isProductTourEnabled = lwdProductTour?.enabled === true;
  const lwdGenericAwarenessModal = useFeature("lwdGenericAwarenessModal");
  const isGenericAwarenessModalEnabled = lwdGenericAwarenessModal?.enabled === true;
  const lwdPayTab = useFeature("lwdPayTab");
  const isPayTabEnabled = !!lwdPayTab?.enabled;
  const lwdContacts = useFeature("lwdContacts");
  const isContactsEnabled = !!lwdContacts?.enabled;
  const { state: liveAppCatalog } = useRemoteLiveAppContext();
  const isLiveAppCatalogLoaded = !!liveAppCatalog.value || !!liveAppCatalog.error;
  const predictionsFlag = useFeature("ptxPredictionsLiveAppDesktop");
  const predictionsManifest = useLiveAppManifest(
    predictionsFlag?.params?.manifest_id || PREDICTIONS_LIVE_APP_ID,
  );
  const isPredictionsAvailable =
    !!predictionsFlag?.enabled && (!!predictionsManifest || !isLiveAppCatalogLoaded);
  const accountsPath = ACCOUNTS_SIDEBAR_PATH;

  const navigate = useCallback<NavigateFn>(
    (pathname, state, search, options) => {
      const hasNewPathname = pathname !== location.pathname;
      const hasNewSearch = typeof search === "string" && search !== location.search;
      const hasNewState = JSON.stringify(state) !== JSON.stringify(location.state);
      const fullPath = search ? `${pathname}${search}` : pathname;

      if (hasNewPathname || hasNewSearch) {
        setTrackingSource("deeplink");
        routerNavigate(fullPath, { state, ...options });
      } else if (!hasNewPathname && hasNewState) {
        setTrackingSource("deeplink");
        routerNavigate(fullPath, { state, replace: true });
      }
    },
    [routerNavigate, location],
  );

  const context: DeeplinkHandlerContext = useMemo(
    () => ({
      dispatch,
      accounts,
      hasCompletedOnboarding,
      navigate,
      openAddAccountFlow,
      openAssetFlow,
      openSendFlow,
      postOnboardingDeeplinkHandler,
      tryRedirectToPostOnboardingOrRecover,
      currentPathname: location.pathname,
      currentSearch: location.search,
      currentLocationState: location.state,
      accountsPath,
      recoverAppId,
      isProductTourEnabled,
      isGenericAwarenessModalEnabled,
      isPayTabEnabled,
      isContactsEnabled,
      isPredictionsAvailable,
      hasLedgerSyncTrustchain,
      isLedgerSyncFaked,
    }),
    [
      dispatch,
      accounts,
      hasCompletedOnboarding,
      navigate,
      openAddAccountFlow,
      openAssetFlow,
      openSendFlow,
      postOnboardingDeeplinkHandler,
      tryRedirectToPostOnboardingOrRecover,
      location.pathname,
      location.search,
      location.state,
      accountsPath,
      recoverAppId,
      isProductTourEnabled,
      isGenericAwarenessModalEnabled,
      isPayTabEnabled,
      isContactsEnabled,
      isPredictionsAvailable,
      hasLedgerSyncTrustchain,
      isLedgerSyncFaked,
    ],
  );

  const handler = useCallback(
    (deeplink: string, triggeredAppStart: boolean) => {
      const parsed = parseDeepLink(deeplink);

      trackDeeplinkingEvent(parsed.tracking, triggeredAppStart);

      const route = createRoute(parsed);

      dispatch(closeAllModal());
      dispatch(closeModularDialog());
      dispatch(closeSendFlowDialog());
      setDrawer();

      // During setup these links close Recover. Sync and success come before Home.
      if (
        matchPath("/recover/:appId", location.pathname) &&
        (route.type === "post-onboarding" || parsed.url === "portfolio" || !parsed.url) &&
        returnToDeviceSetup(routerNavigate, location.state)
      ) {
        return;
      }
      executeHandler(route, context);
    },
    [context, dispatch, location, routerNavigate],
  );

  return { handler };
}
