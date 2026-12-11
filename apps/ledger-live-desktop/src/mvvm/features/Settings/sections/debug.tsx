import React, { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { userIdSelector } from "@domain/entity-client-identity";
import {
  DebugHub,
  DebugSectionMenu,
  parseDebugPath,
  RemoveAllAccountsRow,
  toDebugPath,
  type DebugNavigationPort,
  type SettingsDebugPort,
  type SettingsDebugUpdate,
} from "@features/flow-settings-debug";
import { AppJsonImporter, DebugToolPage } from "@features/flow-settings-debug/web";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { initAccounts } from "~/renderer/actions/accounts";
import { setEnvOnAllThreads } from "~/helpers/env";
import { setMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { importAppJsonFile } from "~/renderer/screens/settings/sections/Developer/AppJsonImporter/importAppJsonFile";
import { restoreDebugSettings, forgetDebugDevices } from "~/renderer/actions/debugSettings";
import { DESKTOP_DEBUG_PAGES, isDesktopDebugPage } from "./debugPages";
import {
  DESKTOP_DEVTOOLS_ADDRESS,
  getDesktopDebugDialog,
  getDesktopDebugDrawer,
  getDesktopDebugRoute,
  type DesktopDebugDialogId,
} from "./debugScreenRoutes";
import { useDesktopRecoverDeeplinks } from "./useDesktopRecoverDeeplinks";

const BrazeToolsDialog = lazy(() => import("LLD/features/DynamicContent/Debug"));
const DevToolsScreen = lazy(() => import("LLD/features/DevTools/screens/DevToolsScreen"));

/** The Debug section's port on desktop: the user id from the store, the debug env toggles and the Recover deeplinks environment. */
function useDesktopDebugSettingsPort(): SettingsDebugPort {
  const navigate = useNavigate();
  const userId = useSelector(userIdSelector);
  const analyticsConsole = useEnv("ANALYTICS_CONSOLE");
  const themeToggle = useEnv("DEBUG_THEME");
  const mockServerTransport = useEnv("MOCK_SERVER_TRANSPORT");
  const extendedAccountSearch = useEnv("SCAN_FOR_INVALID_PATHS");
  const forceProvider = useEnv("FORCE_PROVIDER");
  const eip1559MinimumFeesGate = useEnv("EIP1559_MINIMUM_FEES_GATE");
  const eip1559PriorityFeeLowerGate = useEnv("EIP1559_PRIORITY_FEE_LOWER_GATE");
  const eip1559BaseFeeMultiplier = useEnv("EIP1559_BASE_FEE_MULTIPLIER");
  const networkLogs = useEnv("ENABLE_NETWORK_LOGS");
  const { recoverDeeplinks, setProdDeeplinks } = useDesktopRecoverDeeplinks();
  const values = useMemo(
    () => ({
      userId,
      analyticsConsole,
      themeToggle,
      recoverDeeplinks,
      mockServerTransport,
      extendedAccountSearch,
      forceProvider,
      eip1559MinimumFeesGate,
      eip1559PriorityFeeLowerGate,
      eip1559BaseFeeMultiplier,
      networkLogs,
    }),
    [
      userId,
      analyticsConsole,
      themeToggle,
      recoverDeeplinks,
      mockServerTransport,
      extendedAccountSearch,
      forceProvider,
      eip1559MinimumFeesGate,
      eip1559PriorityFeeLowerGate,
      eip1559BaseFeeMultiplier,
      networkLogs,
    ],
  );
  const setValue = useCallback(
    (update: SettingsDebugUpdate) => {
      switch (update.key) {
        case "analyticsConsole":
          setEnv("ANALYTICS_CONSOLE", update.value);
          return;
        case "themeToggle":
          setEnv("DEBUG_THEME", update.value);
          return;
        case "recoverDeeplinks":
          setProdDeeplinks(update.value);
          return;
        case "mockServerTransport":
          setMockServerTransportEnabled(update.value);
          return;
        case "extendedAccountSearch":
          setEnvOnAllThreads("SCAN_FOR_INVALID_PATHS", update.value);
          return;
        case "forceProvider":
          getDeviceManagementKit().setProvider(update.value);
          setEnvOnAllThreads("FORCE_PROVIDER", update.value);
          return;
        case "eip1559MinimumFeesGate":
          setEnvOnAllThreads("EIP1559_MINIMUM_FEES_GATE", update.value);
          return;
        case "eip1559PriorityFeeLowerGate":
          setEnvOnAllThreads("EIP1559_PRIORITY_FEE_LOWER_GATE", update.value);
          return;
        case "eip1559BaseFeeMultiplier":
          setEnvOnAllThreads("EIP1559_BASE_FEE_MULTIPLIER", update.value);
          return;
        case "networkLogs":
          setEnvOnAllThreads("ENABLE_NETWORK_LOGS", update.value);
          return;
      }
    },
    [setProdDeeplinks],
  );
  const dispatch = useDispatch();
  const { t } = useTranslation();
  return useMemo(
    () => ({
      values,
      setValue,
      restoreSettings: () => {
        if (!window.confirm(t("settings.debug.confirmRestoreSettings"))) return;
        flushSync(() => dispatch(restoreDebugSettings()));
        navigate("/onboarding", { replace: true });
      },
      forgetDevices: () => {
        if (window.confirm(t("settings.debug.confirmForgetDevices")))
          dispatch(forgetDebugDevices());
      },
    }),
    [values, setValue, dispatch, navigate, t],
  );
}

type DesktopDebugSectionProps = Readonly<{ subPath: string }>;

const openedFrom = (state: unknown) =>
  typeof state === "object" && state !== null && "openedFrom" in state
    ? state.openedFrom
    : undefined;

/** Goes back in history to the page it came from, so the arrows of a menu and a tool never loop. */
function useDesktopDebugNavigation(
  isOnToolPage: boolean,
  onOpenDialog: (dialog: DesktopDebugDialogId) => void,
): DebugNavigationPort {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();

  return useMemo(() => {
    const goForward = (path: string) => navigate(path, { state: { openedFrom: pathname } });
    const goBackTo = (path: string) => {
      if (openedFrom(state) === path) navigate(-1);
      else navigate(path, { replace: true });
    };

    return {
      open: destination => {
        if (destination.kind === "screen") {
          const openDrawer = getDesktopDebugDrawer(destination.screen);
          const dialog = getDesktopDebugDialog(destination.screen);
          const route = getDesktopDebugRoute(destination.screen);
          if (openDrawer) openDrawer();
          else if (dialog) onOpenDialog(dialog);
          else if (route) goForward(route);
          return;
        }
        const path = `/settings/${toDebugPath(destination)}`;
        if (destination.kind === "menu" && !isOnToolPage) goForward(path);
        else goBackTo(path);
      },
    };
  }, [navigate, onOpenDialog, pathname, state, isOnToolPage]);
}

function useCloseDevTools(navigation: DebugNavigationPort) {
  const navigate = useNavigate();
  const { state } = useLocation();
  return useCallback(() => {
    if (openedFrom(state) === undefined) navigation.open({ kind: "hub" });
    else navigate(-1);
  }, [navigate, navigation, state]);
}

function DesktopDebugSectionBody({
  subPath,
  onOpenDialog,
}: DesktopDebugSectionProps & Readonly<{ onOpenDialog: (dialog: DesktopDebugDialogId) => void }>) {
  const [, address = ""] = subPath.split("/");
  const page = isDesktopDebugPage(address) ? address : undefined;
  const isDevTools = address === DESKTOP_DEVTOOLS_ADDRESS;
  const settings = useDesktopDebugSettingsPort();
  const navigation = useDesktopDebugNavigation(page !== undefined || isDevTools, onOpenDialog);
  const port = useMemo(() => ({ settings, navigation }), [settings, navigation]);
  const closeDevTools = useCloseDevTools(navigation);
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const importAppJson = useCallback(
    (content: string) => importAppJsonFile(content, dispatch, t),
    [dispatch, t],
  );
  const removeAllAccounts = useCallback(() => dispatch(initAccounts([])), [dispatch]);

  if (isDevTools) {
    return (
      <div
        data-scrollable-menu
        className="flex min-h-0 flex-1 flex-col pb-32"
        data-testid="settings-debug-devtools"
      >
        <Suspense fallback={null}>
          <DevToolsScreen onClose={closeDevTools} />
        </Suspense>
      </div>
    );
  }

  if (page) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col rounded-xl bg-canvas"
        data-testid="settings-debug-page"
      >
        <DebugToolPage tool={page} navigation={navigation}>
          {DESKTOP_DEBUG_PAGES[page]}
        </DebugToolPage>
      </div>
    );
  }

  const destination = parseDebugPath(subPath, "desktop");

  if (destination.kind === "menu") {
    return (
      <DebugSectionMenu section={destination.section} platform="desktop" port={port}>
        {destination.section === "generators" && (
          <>
            <AppJsonImporter importAppJson={importAppJson} testID="settings-debug-app-json" />
            <RemoveAllAccountsRow removeAllAccounts={removeAllAccounts} />
          </>
        )}
      </DebugSectionMenu>
    );
  }

  return <DebugHub platform="desktop" port={port} />;
}

/** The Debug section of the new Settings on desktop, shown in developer mode behind newSettings. */
export function DesktopDebugSection({ subPath }: DesktopDebugSectionProps) {
  const [openedDialog, setOpenedDialog] = useState<DesktopDebugDialogId>();
  const closeDialog = useCallback(() => setOpenedDialog(undefined), []);

  return (
    <>
      <DesktopDebugSectionBody subPath={subPath} onOpenDialog={setOpenedDialog} />
      {openedDialog === "brazeTools" && (
        <Suspense fallback={null}>
          <BrazeToolsDialog isOpen onClose={closeDialog} />
        </Suspense>
      )}
    </>
  );
}
