import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import {
  createIntent,
  type DeviceConnectionParams,
  type ExecutorState,
} from "@features/platform-device-intent";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Button,
  Pressable,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import { initializationEchoIntentLWMDefinition } from "./intents/initializationEchoIntent/intentLWMDefinition";
import type { InitializationEchoIntentJobState } from "./intents/initializationEchoIntent/types";
import { INITIALIZATION_SCENARIOS } from "./initializationScenarios";

const SCENARIO_PICKER_SNAP_POINTS = ["90%"];

const DEFAULT_CONNECTION_PARAMS: DeviceConnectionParams = {
  acceptedDeviceModelIds: [],
};

const intent = createIntent(initializationEchoIntentLWMDefinition);

export default function DebugDeviceIntentExecutorInitialization() {
  const [selectedScenarioId, setSelectedScenarioId] = useState(INITIALIZATION_SCENARIOS[0].id);
  const [enabled, setEnabled] = useState(false);
  const [executorState, setExecutorState] = useState<ExecutorState | null>(null);
  const [latestJobState, setLatestJobState] = useState<InitializationEchoIntentJobState | null>(
    null,
  );
  const [jobCompleted, setJobCompleted] = useState(false);
  const [jobError, setJobError] = useState<unknown>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const selectedScenario =
    INITIALIZATION_SCENARIOS.find(scenario => scenario.id === selectedScenarioId) ??
    INITIALIZATION_SCENARIOS[0];

  const openPicker = useCallback(() => {
    if (enabled) return;
    setIsPickerOpen(true);
  }, [enabled]);

  const closePicker = useCallback(() => {
    setIsPickerOpen(false);
  }, []);

  const selectScenario = useCallback(
    (scenarioId: string) => {
      if (enabled) return;
      setSelectedScenarioId(scenarioId);
      setExecutorState(null);
      setLatestJobState(null);
      setJobCompleted(false);
      setJobError(null);
      setIsPickerOpen(false);
    },
    [enabled],
  );

  const start = useCallback(() => {
    setExecutorState(null);
    setLatestJobState(null);
    setJobCompleted(false);
    setJobError(null);
    setEnabled(true);
  }, []);

  const stop = useCallback(() => {
    setEnabled(false);
    setExecutorState(null);
  }, []);

  const handleUserCancel = useCallback(() => {
    setEnabled(false);
    setExecutorState(null);
  }, []);

  const executorProps = useMemo(
    () => ({
      enabled: true,
      deviceConnectionParams: DEFAULT_CONNECTION_PARAMS,
      deviceInitializationInput: selectedScenario.input,
      initializerConfig: selectedScenario.initializerConfig,
      intent,
      intentComponentExtraProps: {},
      onExecutorStateChanged: setExecutorState,
      onIntentJobStateChanged: setLatestJobState,
      onIntentJobComplete: () => {
        setJobCompleted(true);
      },
      onIntentJobError: (error: unknown) => {
        setJobError(error);
      },
      cancelIntentRequestId: undefined,
      onUserCancel: handleUserCancel,
    }),
    [handleUserCancel, selectedScenario],
  );

  return (
    <>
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
            DIE Initialization Playground
          </Text>
          <Text typography="body3" lx={{ color: "muted", marginBottom: "s8" }}>
            This playground runs the real Device Intent Executor initializer (connect → open app →
            optional derivation → optional deprecation checks), and then runs a single
            &quot;echo&quot; intent that simply prints the device context the job received once
            initialization succeeded.
          </Text>
          <Text typography="body3" lx={{ color: "muted" }}>
            Each scenario defines two things: an <Text style={{ fontWeight: "600" }}>input</Text>{" "}
            (which app to open, derivation path, deprecation flow, expected account…) and optionally
            an <Text style={{ fontWeight: "600" }}>injected initializer configuration</Text> (e.g. a
            forced minimum app version, or a custom device deprecation config) used to exercise edge
            cases without touching the real backend.
          </Text>
        </Box>

        <Box
          lx={{
            padding: "s12",
            backgroundColor: "surface",
            borderRadius: "md",
            marginBottom: "s16",
          }}
        >
          <Box
            lx={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "s8",
              gap: "s0",
            }}
          >
            <Text typography="body1" lx={{ color: "base", flexShrink: 1 }}>
              Selected Scenario
            </Text>
            <Button appearance="gray" size="sm" onPress={openPicker} disabled={enabled}>
              Change
            </Button>
          </Box>
          <Text typography="body2" lx={{ color: "base", marginBottom: "s4" }}>
            {selectedScenario.title}
          </Text>
          <Text typography="body3" lx={{ color: "muted", marginBottom: "s8" }}>
            {selectedScenario.description}
          </Text>
          <SummaryBox label="Input" value={selectedScenario.inputSummary} />
          <SummaryBox
            label="Initializer config"
            value={selectedScenario.initializerConfigSummary}
            spaced
          />
          <Box lx={{ marginTop: "s12" }}>
            <StateRow label="Executor" value={executorState?.type ?? "-"} />
            <StateRow label="Job completed" value={jobCompleted ? "YES" : "no"} />
            <StateRow label="Job error" value={formatError(jobError)} />
          </Box>
          <Text typography="body3" lx={{ color: "muted", marginTop: "s12", marginBottom: "s4" }}>
            Raw initialization input
          </Text>
          <Text typography="body3" style={{ fontFamily: "monospace" }} lx={{ color: "muted" }}>
            {JSON.stringify(selectedScenario.input, null, 2)}
          </Text>
        </Box>

        {latestJobState ? (
          <Box
            lx={{
              padding: "s12",
              backgroundColor: "surface",
              borderRadius: "md",
              marginBottom: "s16",
            }}
          >
            <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
              Latest Echo Job State
            </Text>
            <Text typography="body3" style={{ fontFamily: "monospace" }} lx={{ color: "muted" }}>
              {JSON.stringify(latestJobState, null, 2)}
            </Text>
          </Box>
        ) : null}

        <Button
          appearance={enabled ? "red" : "base"}
          onPress={enabled ? stop : start}
          lx={{ marginBottom: "s16" }}
        >
          {enabled ? "Stop Initialization" : "Start Initialization"}
        </Button>

        {enabled ? <DeviceIntentExecutor sourceFlow="debug" {...executorProps} /> : null}
      </ScrollView>

      <QueuedBottomSheet
        isRequestingToBeOpened={isPickerOpen}
        onClose={closePicker}
        snapPoints={SCENARIO_PICKER_SNAP_POINTS}
        enablePanDownToClose
      >
        <BottomSheetHeader title="Choose a scenario" spacing density="expanded" />
        <BottomSheetScrollView contentContainerStyle={styles.pickerContent}>
          <>
            {INITIALIZATION_SCENARIOS.map(scenario => (
              <Pressable
                key={scenario.id}
                onPress={() => selectScenario(scenario.id)}
                disabled={enabled}
                accessibilityState={{ selected: scenario.id === selectedScenario.id }}
                lx={{
                  padding: "s12",
                  marginBottom: "s8",
                  borderRadius: "md",
                  backgroundColor: scenario.id === selectedScenario.id ? "activeSubtle" : "surface",
                }}
              >
                <Box lx={{ flex: 1 }}>
                  <Text
                    typography="body2"
                    style={{ fontWeight: "600" }}
                    lx={{ color: "base", marginBottom: "s4" }}
                  >
                    {scenario.title}
                  </Text>
                  <Text typography="body3" lx={{ color: "muted", marginBottom: "s8" }}>
                    {scenario.description}
                  </Text>
                  <SummaryBox label="Input" value={scenario.inputSummary} />
                  <SummaryBox
                    label="Initializer config"
                    value={scenario.initializerConfigSummary}
                    spaced
                  />
                </Box>
              </Pressable>
            ))}
          </>
        </BottomSheetScrollView>
      </QueuedBottomSheet>
    </>
  );
}

function StateRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <Box lx={{ flexDirection: "row", justifyContent: "space-between", marginBottom: "s4" }}>
      <Text typography="body3" lx={{ color: "muted" }}>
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

function SummaryBox({
  label,
  value,
  spaced,
}: Readonly<{ label: string; value: string; spaced?: boolean }>) {
  return (
    <Box
      lx={{
        padding: "s8",
        backgroundColor: "muted",
        borderRadius: "sm",
        marginTop: spaced ? "s8" : "s0",
      }}
    >
      <Text
        typography="body4"
        style={{ fontWeight: "600" }}
        lx={{ color: "muted", marginBottom: "s4" }}
      >
        {label}
      </Text>
      <Text typography="body3" lx={{ color: "base" }}>
        {value}
      </Text>
    </Box>
  );
}

function formatError(error: unknown): string {
  if (!error) return "-";
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error) ?? "Unknown error";
  } catch {
    return "Unknown error";
  }
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  pickerContent: { paddingBottom: 24 },
});
