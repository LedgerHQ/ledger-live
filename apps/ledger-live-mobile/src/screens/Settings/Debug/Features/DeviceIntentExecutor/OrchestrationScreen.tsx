import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Box, Text, Button } from "@ledgerhq/lumen-ui-rnative";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import { DEMO_INTENT_DEFS } from "./intents/registry";
import type { DemoIntentDefinitions } from "./intents/orchestrationTypes";
import { useDemoIntentOrchestration } from "./useDemoIntentOrchestration";

export default function DebugDeviceIntentExecutorOrchestration() {
  const [tickCount, setTickCount] = useState(5);

  const intentDefs = useMemo<DemoIntentDefinitions>(() => DEMO_INTENT_DEFS, []);

  const orchestration = useDemoIntentOrchestration({
    tickCount,
    intentDefs,
  });

  const { enabled, toggleEnabled } = orchestration;
  const jobErrorMessage = formatError(orchestration.jobError);

  const decrementTicks = useCallback(() => {
    if (!enabled) setTickCount(prev => Math.max(1, prev - 1));
  }, [enabled]);

  const incrementTicks = useCallback(() => {
    if (!enabled) setTickCount(prev => prev + 1);
  }, [enabled]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* --- Hint --- */}
      <Box
        lx={{
          padding: "s12",
          backgroundColor: "activeSubtle",
          borderRadius: "md",
          marginBottom: "s16",
        }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Device Intent Executor Playground
        </Text>
        <Text typography="body3" lx={{ color: "muted" }}>
          Exercises the DeviceIntentExecutor lifecycle with a sequence of demo intents. Each intent
          demonstrates a different integration pattern: simple observable job, legacy withDevice
          bridge, DMK signer device action, and interactive user prompt with a DMK device action.
        </Text>
        <Text typography="body3" lx={{ color: "muted", marginTop: "s8" }}>
          Tap "Start Orchestration" to connect a device and run the full sequence.
        </Text>
      </Box>

      {/* --- State display --- */}
      <Box
        lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md", marginBottom: "s16" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Orchestration State
        </Text>
        <StateRow label="Phase" value={orchestration.demoPhase.phase} />
        <StateRow label="Executor" value={orchestration.executorState?.type ?? "—"} />
        <StateRow
          label="Job state"
          value={orchestration.latestJobState ? JSON.stringify(orchestration.latestJobState) : "—"}
        />
        <StateRow label="Job completed" value={orchestration.jobCompleted ? "YES" : "no"} />
        <StateRow label="Job error" value={jobErrorMessage} />
      </Box>

      {/* --- Configuration --- */}
      <Box
        lx={{ marginBottom: "s16", padding: "s12", backgroundColor: "surface", borderRadius: "md" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Configuration
        </Text>
        <Box
          lx={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "s12",
          }}
        >
          <Text typography="body2" lx={{ color: "base" }}>
            Timer tick count
          </Text>
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
            <Button size="sm" appearance="gray" onPress={decrementTicks} disabled={enabled}>
              –
            </Button>
            <Text typography="body2" style={{ fontWeight: "600" }} lx={{ color: "base" }}>
              {tickCount}
            </Text>
            <Button size="sm" appearance="gray" onPress={incrementTicks} disabled={enabled}>
              +
            </Button>
          </Box>
        </Box>
      </Box>

      {/* --- CTA --- */}
      <Button
        appearance={enabled ? "red" : "base"}
        onPress={toggleEnabled}
        lx={{ marginBottom: "s16" }}
      >
        {enabled ? "Stop Orchestration" : "Start Orchestration"}
      </Button>

      {/* --- Executor --- */}
      {orchestration.enabled && (
        <DeviceIntentExecutor sourceFlow="debug" {...orchestration.executorProps} />
      )}
    </ScrollView>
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

function formatError(error: unknown): string {
  if (!error) return "—";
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
});
