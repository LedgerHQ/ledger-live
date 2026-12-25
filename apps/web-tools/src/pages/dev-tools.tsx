import "./dev-tools-setup"; // registers WebHID transport module
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useDispatch } from "react-redux";
import { ThemeProvider } from "@ledgerhq/lumen-ui-react";
import { getSdk } from "@ledgerhq/ledger-key-ring-protocol/index";
import {
  setTrustchain,
  setMemberCredentials,
  resetTrustchainStore,
} from "@ledgerhq/ledger-key-ring-protocol/store";
import { withDeviceOnLedgerSyncApp } from "../trustchain/withDeviceOnLedgerSyncApp";
import type { DevToolsConfig } from "@devtools/shell";
import { WorkspaceLayout } from "@devtools/shell/workspace";
import { readHostParam } from "@devtools/shell/workspace/url";
import {
  useFeatureFlagsToolProps,
  useEnvDevToolProps,
  useProdToggle,
  useTrustchainDevToolProps,
  useCloudSyncDevToolProps,
} from "@devtools/bindings";
import type { Trustchain, MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import { ConnectionSettings, ConnectionStatus } from "@devtools/transport-panel";
import {
  buildTransport,
  buildCopyStoreProtocol,
  buildLogsToolProtocol,
  buildRetrieveConnectedDevicesProtocol,
  combineProtocols,
  pickPairingTarget,
  type Device,
} from "@devtools/wire";
import { store } from "../store";
import { sleepingListener } from "../store/sleepingListener";
import { getConnectedDevices, setDevices, useConnectedDevices } from "../store/useConnectedDevices";
import { useWorkspaceUrl } from "./useWorkspaceUrl";

// Use 127.0.0.1 (not "localhost") to match the relay's IPv4 bind — on macOS
const HUB_URL = "ws://127.0.0.1:9090";
const ROLE = "tool" as const;
const APPLICATION_ID = 16;

const { protocol: logsProtocol, remoteLogs } = buildLogsToolProtocol();
const LOGS_TOOL_PROPS = { live: { name: "the connected app", ...remoteLogs } };

export const wire = buildTransport(
  { hubUrl: HUB_URL, role: ROLE, id: "web-tools" },
  combineProtocols(
    buildCopyStoreProtocol(store, sleepingListener, ROLE),
    buildRetrieveConnectedDevicesProtocol(onConnectedDevicesChange),
    logsProtocol,
  ),
);

/** Pairs with the app the URL names as `host` once it is connected, else keeps the usual pick. */
function pairWithUrlHost() {
  const host = readHostParam(window.location.search);
  wire.setTarget(pickPairingTarget(getConnectedDevices(), wire.getState().target, host));
}

function onConnectedDevicesChange(devices: Device[]) {
  setDevices(devices);
  pairWithUrlHost();
}

window.addEventListener("popstate", pairWithUrlHost);

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeToColorScheme(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useSystemTheme = () =>
  useSyncExternalStore(subscribeToColorScheme, () =>
    window.matchMedia(DARK_QUERY).matches ? "dark" : "light",
  );

/** The tools of the DevTools page, wired to the web tools store. */
export function useDevToolsPageConfig(): DevToolsConfig {
  const dispatch = useDispatch();
  const featureFlagsProps = useFeatureFlagsToolProps();
  const envProps = useEnvDevToolProps();
  const prodToggle = useProdToggle();

  const createTrustchainSdk = useCallback<Parameters<typeof useTrustchainDevToolProps>[0]>(
    ({ trustchainApiBaseUrl }) =>
      getSdk(
        false,
        { applicationId: APPLICATION_ID, name: "DevTools", apiBaseUrl: trustchainApiBaseUrl },
        withDeviceOnLedgerSyncApp,
      ),
    [],
  );

  const createCloudSyncSdk = useCallback<Parameters<typeof useCloudSyncDevToolProps>[0]>(
    ({ trustchainApiBaseUrl }) =>
      getSdk(
        false,
        { applicationId: APPLICATION_ID, name: "DevTools", apiBaseUrl: trustchainApiBaseUrl },
        withDeviceOnLedgerSyncApp,
      ),
    [],
  );

  const onTrustchainChange = useCallback(
    (tc: Trustchain | null) => {
      if (tc !== null) dispatch(setTrustchain(tc));
      // null = devtool cleared trustchain locally; no Redux dispatch to avoid
      // silently rotating memberCredentials via resetTrustchainStore.
    },
    [dispatch],
  );

  const onMemberCredentialsChange = useCallback(
    (mc: MemberCredentials | null) => {
      if (mc !== null) dispatch(setMemberCredentials(mc));
      else dispatch(resetTrustchainStore());
    },
    [dispatch],
  );

  const trustchainProps = useTrustchainDevToolProps(
    createTrustchainSdk,
    prodToggle.trustchainApiBaseUrl,
    onTrustchainChange,
    onMemberCredentialsChange,
    prodToggle.useProd,
    prodToggle.setUseProd,
  );

  const cloudSyncProps = useCloudSyncDevToolProps(
    createCloudSyncSdk,
    prodToggle.cloudSyncApiBaseUrl,
    prodToggle.trustchainApiBaseUrl,
    prodToggle.useProd,
    prodToggle.setUseProd,
  );

  return useMemo(
    () => [
      { id: "feature-flags", config: featureFlagsProps },
      { id: "env", config: envProps },
      { id: "trustchain", config: trustchainProps },
      { id: "cloud-sync", config: cloudSyncProps },
      { id: "logs", config: LOGS_TOOL_PROPS },
    ],
    [featureFlagsProps, envProps, trustchainProps, cloudSyncProps],
  );
}

export default function DevToolsPage() {
  const theme = useSystemTheme();
  const devices = useConnectedDevices();
  const config = useDevToolsPageConfig();
  const wireState = useSyncExternalStore(wire.subscribe, wire.getState, wire.getState);
  const { navigation, onNavigationChange, setTarget } = useWorkspaceUrl({
    devices,
    setWireTarget: wire.setTarget,
  });

  return (
    <ThemeProvider colorScheme="system">
      <div className="flex h-screen bg-canvas">
        <WorkspaceLayout
          config={config}
          theme={theme}
          navigation={navigation}
          onNavigationChange={onNavigationChange}
          settings={
            <ConnectionSettings
              transport={wire.transport}
              hubUrl={wireState.hubUrl}
              setHubUrl={wire.setHubUrl}
              role={wireState.role}
              target={wireState.target}
              setTarget={setTarget}
              devices={devices}
            />
          }
          status={{
            trigger: <ConnectionStatus transport={wire.transport} target={wireState.target} />,
          }}
        />
      </div>
    </ThemeProvider>
  );
}
