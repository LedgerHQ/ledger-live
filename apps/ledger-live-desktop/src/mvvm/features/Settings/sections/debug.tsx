import React, { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { userIdSelector } from "@domain/entity-client-identity";
import {
  DebugHub,
  DebugSectionMenu,
  parseDebugPath,
  toDebugPath,
  type DebugNavigationPort,
  type SettingsDebugPort,
  type SettingsDebugUpdate,
} from "@features/flow-settings-debug";
import { AppJsonImporter } from "@features/flow-settings-debug/web";
import useEnv from "@features/platform-env";
import { setEnv } from "@shared/env";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { importAppJsonFile } from "~/renderer/screens/settings/sections/Developer/AppJsonImporter/importAppJsonFile";
import { getDesktopDebugPage } from "./debugPages";
import { getDesktopDebugRoute } from "./debugScreenRoutes";
import { useDesktopRecoverDeeplinks } from "./useDesktopRecoverDeeplinks";

/** The Debug section's port on desktop: the user id from the store, the debug env toggles and the Recover deeplinks environment. */
function useDesktopDebugSettingsPort(): SettingsDebugPort {
  const userId = useSelector(userIdSelector);
  const analyticsConsole = useEnv("ANALYTICS_CONSOLE");
  const themeToggle = useEnv("DEBUG_THEME");
  const mockServerTransport = useEnv("MOCK_SERVER_TRANSPORT");
  const { recoverDeeplinks, setProdDeeplinks } = useDesktopRecoverDeeplinks();
  const values = useMemo(
    () => ({ userId, analyticsConsole, themeToggle, recoverDeeplinks, mockServerTransport }),
    [userId, analyticsConsole, themeToggle, recoverDeeplinks, mockServerTransport],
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
      }
    },
    [setProdDeeplinks],
  );
  return useMemo(() => ({ values, setValue }), [values, setValue]);
}

type DesktopDebugSectionProps = Readonly<{ subPath: string }>;

const OPENED_FROM_HUB = { openedFromHub: true };

const isOpenedFromHub = (state: unknown) =>
  typeof state === "object" && state !== null && "openedFromHub" in state;

function useDesktopDebugNavigation(): DebugNavigationPort {
  const navigate = useNavigate();
  const { state } = useLocation();

  return useMemo(
    () => ({
      open: destination => {
        if (destination.kind === "screen") {
          const route = getDesktopDebugRoute(destination.screen);
          if (route) navigate(route);
        } else if (destination.kind === "menu") {
          navigate(`/settings/${toDebugPath(destination)}`, { state: OPENED_FROM_HUB });
        } else if (isOpenedFromHub(state)) {
          navigate(-1);
        } else {
          navigate(`/settings/${toDebugPath(destination)}`, { replace: true });
        }
      },
    }),
    [navigate, state],
  );
}

/** The Debug section of the new Settings on desktop, shown in developer mode behind newSettings. */
export function DesktopDebugSection({ subPath }: DesktopDebugSectionProps) {
  const settings = useDesktopDebugSettingsPort();
  const navigation = useDesktopDebugNavigation();
  const port = useMemo(() => ({ settings, navigation }), [settings, navigation]);
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const importAppJson = useCallback(
    (content: string) => importAppJsonFile(content, dispatch, t),
    [dispatch, t],
  );

  const [, address = ""] = subPath.split("/");
  const debugPage = getDesktopDebugPage(address);
  if (debugPage) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col rounded-xl bg-surface"
        data-testid="settings-debug-page"
      >
        {debugPage}
      </div>
    );
  }

  const destination = parseDebugPath(subPath, "desktop");

  if (destination.kind === "menu") {
    return (
      <DebugSectionMenu section={destination.section} platform="desktop" port={port}>
        {destination.section === "generators" && (
          <AppJsonImporter importAppJson={importAppJson} testID="settings-debug-app-json" />
        )}
      </DebugSectionMenu>
    );
  }

  return <DebugHub platform="desktop" port={port} />;
}
