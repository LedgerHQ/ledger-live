import { useMemo, useSyncExternalStore } from "react";
import { Divider, Tag, ThemeProvider } from "@ledgerhq/lumen-ui-react";
import { useCryptoAssetsListToolProps, useWalletFeaturesToolProps } from "@devtools/bindings";
import type { DevToolsConfig } from "@devtools/shell";
import { WorkspaceLayout } from "@devtools/shell/workspace";
import { ConnectionSettings, ConnectionStatus } from "@devtools/transport-panel";
import { useConnectedDevices } from "../store/useConnectedDevices";
import { useDevToolsPageConfig, wire } from "./dev-tools";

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

const BUILD_MODE = process.env.NODE_ENV === "production" ? "production" : "development";

function EnvironmentSettings() {
  return (
    <div className="flex flex-col gap-8 p-16">
      <span className="body-2-semi-bold text-base">Environment</span>
      <div className="flex items-center justify-between gap-16">
        <span className="body-3 text-muted">Build</span>
        <Tag
          label={BUILD_MODE}
          appearance={BUILD_MODE === "production" ? "warning" : "gray"}
          size="sm"
        />
      </div>
      <div className="flex items-center justify-between gap-16">
        <span className="body-3 text-muted">Host</span>
        <span className="body-3 text-base">{window.location.host}</span>
      </div>
    </div>
  );
}

function RelayStatusDetails({ hubUrl }: Readonly<{ hubUrl: string }>) {
  return (
    <div className="flex flex-col gap-12 p-4">
      <div className="flex flex-col gap-4">
        <span className="body-2-semi-bold">DevTools relay</span>
        <code className="body-3 text-muted">{hubUrl}</code>
      </div>
      <p className="body-3 text-muted">
        Offline? Start the relay with <code>pnpm --filter @devtools/relay start</code>, or change
        its URL in Settings.
      </p>
    </div>
  );
}

/** A manual test page for WorkspaceLayout, with the tools of the DevTools page and two more. */
export default function DevToolsPlayground() {
  const theme = useSystemTheme();
  const devices = useConnectedDevices();
  const wireState = useSyncExternalStore(wire.subscribe, wire.getState, wire.getState);
  const pageConfig = useDevToolsPageConfig();
  const walletFeaturesProps = useWalletFeaturesToolProps("lwdWallet40");
  const cryptoAssetsListProps = useCryptoAssetsListToolProps();
  const config: DevToolsConfig = useMemo(
    () => [
      ...pageConfig,
      { id: "wallet-features", config: walletFeaturesProps },
      { id: "crypto-assets-list", config: cryptoAssetsListProps },
    ],
    [pageConfig, walletFeaturesProps, cryptoAssetsListProps],
  );

  return (
    <ThemeProvider colorScheme="system">
      <div className="flex h-screen bg-canvas">
        <WorkspaceLayout
          config={config}
          theme={theme}
          settings={
            <>
              <EnvironmentSettings />
              <Divider />
              <ConnectionSettings
                transport={wire.transport}
                hubUrl={wireState.hubUrl}
                setHubUrl={wire.setHubUrl}
                role={wireState.role}
                target={wireState.target}
                setTarget={wire.setTarget}
                devices={devices}
              />
            </>
          }
          status={{
            trigger: <ConnectionStatus transport={wire.transport} target={wireState.target} />,
            details: <RelayStatusDetails hubUrl={wireState.hubUrl} />,
          }}
        />
      </div>
    </ThemeProvider>
  );
}
