import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import {
  connectDevice,
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
  type ConnectDeviceInput,
  type DisplayedDevice,
  useDeviceManagementKit,
} from "@ledgerhq/live-dmk-mobile";
import { Box, Text, Button } from "@ledgerhq/lumen-ui-rnative";
import type { Subscription } from "rxjs";
import { useSelector } from "~/context/hooks";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import { isMockServerEnabledSelector } from "~/reducers/settings";
import { KnownDevice } from "@ledgerhq/live-dmk-shared";

type DeviceConnectionResult = Parameters<ConnectDeviceInput["onConnected"]>[0];

type StateHistoryEntry = {
  id: number;
  timestamp: string;
  type: ConnectDeviceUIState["type"];
  details: string;
};

type RunStatus = "idle" | "running" | "stopped";

export default function DebugConnectDeviceScreen() {
  const dmk = useDeviceManagementKit();
  const knownDevices = useSelector(knownDevicesSelector);
  const isMockServerEnabled = useSelector(isMockServerEnabledSelector);
  const subscriptionRef = useRef<Subscription | null>(null);
  const historyIdRef = useRef(0);

  const [status, setStatus] = useState<RunStatus>("idle");
  const [currentState, setCurrentState] = useState<ConnectDeviceUIState | null>(null);
  const [stateHistory, setStateHistory] = useState<StateHistoryEntry[]>([]);
  const [lastError, setLastError] = useState<unknown>(null);
  const [connectionResult, setConnectionResult] = useState<DeviceConnectionResult | null>(null);

  const appendState = useCallback((state: ConnectDeviceUIState) => {
    setCurrentState(state);
    setStateHistory(history => [
      {
        id: historyIdRef.current++,
        timestamp: new Date().toLocaleTimeString(),
        type: state.type,
        details: formatStateDetails(state),
      },
      ...history.slice(0, 19),
    ]);
  }, []);

  const handleConnected = useCallback((result: DeviceConnectionResult) => {
    setConnectionResult(result);
  }, []);

  const stop = useCallback(() => {
    subscriptionRef.current?.unsubscribe();
    subscriptionRef.current = null;
    setStatus("stopped");
    setCurrentState(null);
    setStateHistory([]);
    setLastError(null);
    setConnectionResult(null);
  }, []);

  const start = useCallback(() => {
    if (!dmk || subscriptionRef.current) {
      return;
    }

    setStatus("running");
    setCurrentState(null);
    setStateHistory([]);
    setLastError(null);
    setConnectionResult(null);

    subscriptionRef.current = connectDevice({
      knownDevices,
      dmk,
      onConnected: handleConnected,
      isMockServerEnabled,
    }).subscribe({
      next: appendState,
      error: error => {
        subscriptionRef.current = null;
        setLastError(error);
        setStatus("stopped");
      },
    });
  }, [appendState, dmk, handleConnected, knownDevices, isMockServerEnabled]);

  useEffect(() => stop, [stop]);

  const isRunning = status === "running";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Box
        lx={{
          padding: "s12",
          backgroundColor: "activeSubtle",
          borderRadius: "md",
          marginBottom: "s16",
        }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Connect Device Playground
        </Text>
        <Text typography="body3" lx={{ color: "muted" }}>
          Exercises connectDevice, the connect-device flow used by Device Intent Executor. It uses
          the persisted known devices from Redux, starts real DMK discovery, and exposes the
          callbacks emitted to the UI.
        </Text>
      </Box>

      <Box
        lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md", marginBottom: "s16" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Controls
        </Text>
        <StateRow label="DMK" value={dmk ? "ready" : "unavailable"} />
        <StateRow label="Runner" value={status} />
        <StateRow label="Known devices" value={String(knownDevices.length)} />
        <StateRow label="Current UI state" value={currentState?.type ?? "-"} />
        <StateRow label="Last error" value={formatUnknown(lastError)} />
        <Box lx={{ flexDirection: "row", gap: "s12", marginTop: "s12" }}>
          <Button appearance="base" onPress={start} disabled={!dmk || isRunning} lx={{ flex: 1 }}>
            Start
          </Button>
          <Button appearance="red" onPress={stop} disabled={!isRunning} lx={{ flex: 1 }}>
            Stop
          </Button>
        </Box>
      </Box>

      <Box
        lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md", marginBottom: "s16" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Known Devices
        </Text>
        {knownDevices.length === 0 ? (
          <Text typography="body2" lx={{ color: "muted" }}>
            No BLE known devices are stored. Starting the flow should emit no-known-device.
          </Text>
        ) : (
          knownDevices.map(device => <KnownDeviceCard key={device.id} device={device} />)
        )}
      </Box>

      <Box
        lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md", marginBottom: "s16" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Current UI State: {currentState?.type ?? "-"}
        </Text>
        {currentState ? (
          <>
            {renderConnectDeviceState(currentState)}
            <Text typography="body3" lx={{ color: "muted", marginTop: "s12", marginBottom: "s4" }}>
              Serializable state
            </Text>
            <Text typography="body3" style={{ fontFamily: "monospace" }} lx={{ color: "muted" }}>
              {JSON.stringify(toSerializableState(currentState), null, 2)}
            </Text>
          </>
        ) : (
          <Text typography="body2" lx={{ color: "muted" }}>
            Start the playground to receive connect-device UI states.
          </Text>
        )}
      </Box>

      {connectionResult ? (
        <Box
          lx={{
            padding: "s12",
            backgroundColor: "successTransparent",
            borderRadius: "md",
            marginBottom: "s16",
          }}
        >
          <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
            Connection Result
          </Text>
          <Text typography="body3" style={{ fontFamily: "monospace" }} lx={{ color: "muted" }}>
            {JSON.stringify(toSerializableConnectionResult(connectionResult), null, 2)}
          </Text>
        </Box>
      ) : null}

      <Box lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md" }}>
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          State History
        </Text>
        {stateHistory.length === 0 ? (
          <Text typography="body2" lx={{ color: "muted" }}>
            No state emitted yet.
          </Text>
        ) : (
          stateHistory.map(entry => <StateHistoryCard key={entry.id} entry={entry} />)
        )}
      </Box>
    </ScrollView>
  );
}

function KnownDeviceCard({ device }: Readonly<{ device: KnownDevice }>) {
  return (
    <Box lx={{ padding: "s12", backgroundColor: "muted", borderRadius: "md", marginBottom: "s12" }}>
      <Text
        typography="body2"
        style={{ fontWeight: "600" }}
        lx={{ color: "base", marginBottom: "s8" }}
      >
        {device.name || "Unnamed device"}
      </Text>
      <StateRow label="ID" value={device.id} />
      <StateRow label="Model" value={String(device.deviceModelId)} />
      <StateRow label="Transport" value={device.transport} />
    </Box>
  );
}

function DisplayedDeviceCard({ device }: Readonly<{ device: DisplayedDevice }>) {
  return (
    <Box lx={{ padding: "s12", backgroundColor: "muted", borderRadius: "md", marginBottom: "s12" }}>
      <Text
        typography="body2"
        style={{ fontWeight: "600" }}
        lx={{ color: "base", marginBottom: "s8" }}
      >
        {device.knownDevice.name || "Unnamed device"}
      </Text>
      <StateRow label="Availability" value={device.type} />
      <StateRow label="ID" value={device.knownDevice.id} />
      <StateRow label="Model" value={String(device.knownDevice.deviceModelId)} />
      <Button
        appearance={device.type === "available" ? "base" : "gray"}
        onPress={device.onSelect}
        lx={{ marginTop: "s12" }}
      >
        Select
      </Button>
    </Box>
  );
}

function StateHistoryCard({ entry }: Readonly<{ entry: StateHistoryEntry }>) {
  return (
    <Box lx={{ padding: "s8", backgroundColor: "muted", borderRadius: "sm", marginBottom: "s8" }}>
      <StateRow label={entry.timestamp} value={entry.type} />
      <Text typography="body3" lx={{ color: "muted" }}>
        {entry.details}
      </Text>
    </Box>
  );
}

function StateRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <Box
      lx={{ flexDirection: "row", justifyContent: "space-between", marginBottom: "s4", gap: "s12" }}
    >
      <Text typography="body3" lx={{ color: "muted", flexShrink: 0 }}>
        {label}
      </Text>
      <Text
        typography="body3"
        style={{ fontWeight: "600", textAlign: "right" }}
        lx={{ color: "base", flexShrink: 1 }}
      >
        {value}
      </Text>
    </Box>
  );
}

function renderConnectDeviceState(state: ConnectDeviceUIState): React.ReactNode {
  switch (state.type) {
    case ConnectDeviceUIStateTypes.Loading:
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          Loading connect-device state.
        </Text>
      );
    case ConnectDeviceUIStateTypes.NoKnownDevice:
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          The connect-device flow has no known device to match against discovery.
        </Text>
      );
    case ConnectDeviceUIStateTypes.Discovering:
      return state.devices.length > 0 ? (
        <>
          {state.devices.map(device => (
            <DisplayedDeviceCard key={device.knownDevice.id} device={device} />
          ))}
        </>
      ) : (
        <Text typography="body2" lx={{ color: "muted" }}>
          Discovering, but no known device is currently displayed.
        </Text>
      );
    case ConnectDeviceUIStateTypes.WaitingForSelectedDevice:
      return (
        <Box lx={{ padding: "s12", backgroundColor: "muted", borderRadius: "md" }}>
          <Text
            typography="body2"
            style={{ fontWeight: "600" }}
            lx={{ color: "base", marginBottom: "s8" }}
          >
            Waiting for selected device
          </Text>
          <StateRow label="Name" value={state.device.name ?? "Discovered Device"} />
          <StateRow label="ID" value={state.device.id} />
          <StateRow label="Model" value={String(state.device.deviceModelId)} />
        </Box>
      );
    case ConnectDeviceUIStateTypes.DiscoveryError:
      return (
        <Box lx={{ padding: "s12", backgroundColor: "errorTransparent", borderRadius: "md" }}>
          <StateRow label="Type" value={state.error.type} />
          <StateRow label="Transport" value={state.error.transportId ?? "-"} />
          <StateRow label="Resolution" value={state.error.resolution?.type ?? "none"} />
          <Box lx={{ flexDirection: "row", gap: "s12", marginTop: "s12" }}>
            {state.retry ? (
              <Button appearance="base" onPress={state.retry} lx={{ flex: 1 }}>
                Retry
              </Button>
            ) : null}
            <Button appearance="gray" onPress={state.ignore} lx={{ flex: 1 }}>
              Ignore
            </Button>
          </Box>
        </Box>
      );
    case ConnectDeviceUIStateTypes.Connecting:
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          Connecting to the selected matched device.
        </Text>
      );
    case ConnectDeviceUIStateTypes.ConnectionError:
      return (
        <Box lx={{ padding: "s12", backgroundColor: "errorTransparent", borderRadius: "md" }}>
          <StateRow label="Type" value={state.error.type} />
          <Text typography="body3" lx={{ color: "muted", marginTop: "s8" }}>
            {formatUnknown("error" in state.error ? state.error.error : null)}
          </Text>
          <Box lx={{ flexDirection: "row", gap: "s12", marginTop: "s12" }}>
            <Button appearance="base" onPress={state.retry} lx={{ flex: 1 }}>
              Retry
            </Button>
            <Button appearance="gray" onPress={state.ignore} lx={{ flex: 1 }}>
              Ignore
            </Button>
          </Box>
        </Box>
      );
    case ConnectDeviceUIStateTypes.Connected:
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          Connected. The onConnected callback should have received the connection result.
        </Text>
      );
    case ConnectDeviceUIStateTypes.UnknownError:
      return (
        <Box lx={{ padding: "s12", backgroundColor: "errorTransparent", borderRadius: "md" }}>
          <Text typography="body3" lx={{ color: "muted" }}>
            Unknown error escaped the connect-device state machine.
          </Text>
          <Text typography="body3" lx={{ color: "muted", marginTop: "s8" }}>
            {formatUnknown(state.error)}
          </Text>
        </Box>
      );
    default:
      return assertNever(state);
  }
}

function formatStateDetails(state: ConnectDeviceUIState): string {
  switch (state.type) {
    case ConnectDeviceUIStateTypes.Loading:
      return "Loading connect-device state.";
    case ConnectDeviceUIStateTypes.NoKnownDevice:
      return "No known device was provided.";
    case ConnectDeviceUIStateTypes.Discovering:
      return `${state.devices.length} displayed known device(s).`;
    case ConnectDeviceUIStateTypes.WaitingForSelectedDevice:
      return `Waiting for ${state.device.name}.`;
    case ConnectDeviceUIStateTypes.DiscoveryError:
      return `Discovery error: ${state.error.type}.`;
    case ConnectDeviceUIStateTypes.Connecting:
      return "Connecting to the selected device.";
    case ConnectDeviceUIStateTypes.ConnectionError:
      return `Connection error: ${state.error.type}.`;
    case ConnectDeviceUIStateTypes.Connected:
      return "Connected.";
    case ConnectDeviceUIStateTypes.UnknownError:
      return "Unknown error escaped the connect-device state machine.";
    default:
      return assertNever(state);
  }
}

function toSerializableState(state: ConnectDeviceUIState): unknown {
  switch (state.type) {
    case ConnectDeviceUIStateTypes.Loading:
    case ConnectDeviceUIStateTypes.NoKnownDevice:
    case ConnectDeviceUIStateTypes.Connecting:
    case ConnectDeviceUIStateTypes.Connected:
      return state;
    case ConnectDeviceUIStateTypes.Discovering:
      return {
        type: state.type,
        devices: state.devices.map(device => ({
          type: device.type,
          knownDevice: device.knownDevice,
          onSelect: "[Function]",
        })),
      };
    case ConnectDeviceUIStateTypes.WaitingForSelectedDevice:
      return state;
    case ConnectDeviceUIStateTypes.DiscoveryError:
      return {
        type: state.type,
        error: {
          ...state.error,
          resolution: state.error.resolution
            ? {
                type: state.error.resolution.type,
                retry: state.error.resolution.type === "none" ? undefined : "[Function]",
              }
            : undefined,
        },
        retry: state.retry ? "[Function]" : undefined,
        ignore: "[Function]",
      };
    case ConnectDeviceUIStateTypes.ConnectionError:
      return {
        type: state.type,
        error: state.error,
        retry: "[Function]",
        ignore: "[Function]",
      };
    case ConnectDeviceUIStateTypes.UnknownError:
      return {
        type: state.type,
        error: formatUnknown(state.error),
      };
    default:
      return assertNever(state);
  }
}

function toSerializableConnectionResult(result: DeviceConnectionResult): unknown {
  return {
    sessionId: result.sessionId,
    compatDeviceId: result.compatDeviceId,
    compatDeviceName: result.compatDeviceName,
    compatDeviceWired: result.compatDeviceWired,
    connectedDevice: {
      id: result.connectedDevice.id,
      modelId: result.connectedDevice.modelId,
      name: result.connectedDevice.name,
      type: result.connectedDevice.type,
    },
    dmk: "[DeviceManagementKit]",
  };
}

function formatUnknown(value: unknown): string {
  if (!value) {
    return "-";
  }

  if (value instanceof Error) {
    return value.message;
  }

  if (typeof value === "string") {
    return value;
  }

  try {
    return JSON.stringify(value);
  } catch {
    if (typeof value === "object") {
      return "[Unserializable object]";
    }

    return String(value);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled connect device state: ${JSON.stringify(value)}`);
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
});
