import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import {
  createIntent,
  type DeviceConnectionParams,
  type ExecutorState,
} from "@features/platform-device-intent";
import type {
  RegisterExternalAddressIntentInput,
  RegisterExternalAddressJobState,
} from "@features/platform-contacts/device/intents";
import { registerExternalAddressIntentLWMDefinition } from "LLM/features/Contacts/deviceIntents/registerExternalAddressIntent/intentLWMDefinition";
import { Box, Text, Button } from "@ledgerhq/lumen-ui-rnative";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";

const DEFAULT_CONNECTION_PARAMS: DeviceConnectionParams = {
  acceptedDeviceModelIds: [],
};

const CONTACTS_VALIDATION_INPUT: RegisterExternalAddressIntentInput = {
  contactName: "DIE validation",
  scope: "Ethereum",
  address: "0x1111111111111111111111111111111111111111",
  blockchainFamily: "evm",
  chainId: 1,
};

const contactsValidationIntent = createIntent(
  registerExternalAddressIntentLWMDefinition,
  CONTACTS_VALIDATION_INPUT,
);

export default function DebugDeviceIntentExecutorContactsValidation() {
  const [enabled, setEnabled] = useState(false);
  const [executorState, setExecutorState] = useState<ExecutorState | null>(null);
  const [latestJobState, setLatestJobState] = useState<RegisterExternalAddressJobState | null>(
    null,
  );
  const [jobCompleted, setJobCompleted] = useState(false);
  const [jobError, setJobError] = useState<unknown>(null);

  const resetRunState = useCallback(() => {
    setExecutorState(null);
    setLatestJobState(null);
    setJobCompleted(false);
    setJobError(null);
  }, []);

  const handleUserCancel = useCallback(() => {
    setEnabled(false);
    setExecutorState(null);
  }, []);

  const executorProps = useMemo(
    () => ({
      enabled: true,
      deviceConnectionParams: DEFAULT_CONNECTION_PARAMS,
      deviceInitializationInput: {
        appName: "BOLOS",
        dependencies: [],
        requireLatestFirmware: false,
      },
      intent: contactsValidationIntent,
      intentComponentExtraProps: undefined,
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
    [handleUserCancel],
  );

  const start = useCallback(() => {
    resetRunState();
    setEnabled(true);
  }, [resetRunState]);

  const stop = useCallback(() => {
    setEnabled(false);
    setExecutorState(null);
  }, []);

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
          Contacts DIE Validation
        </Text>
        <Text typography="body3" lx={{ color: "muted" }}>
          Runs the Contacts register-external-address intent with deterministic development input.
        </Text>
      </Box>

      <Box
        lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md", marginBottom: "s16" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Intent state
        </Text>
        <StateRow label="Executor" value={executorState?.type ?? "-"} />
        <StateRow label="Job state" value={latestJobState ? JSON.stringify(latestJobState) : "-"} />
        <StateRow label="Job completed" value={jobCompleted ? "YES" : "no"} />
        <StateRow label="Job error" value={formatError(jobError)} />
      </Box>

      <Box
        lx={{ padding: "s12", backgroundColor: "surface", borderRadius: "md", marginBottom: "s16" }}
      >
        <Text typography="body1" lx={{ color: "base", marginBottom: "s8" }}>
          Intent input
        </Text>
        <Text typography="body3" style={{ fontFamily: "monospace" }} lx={{ color: "muted" }}>
          {JSON.stringify(CONTACTS_VALIDATION_INPUT, null, 2)}
        </Text>
      </Box>

      <Button
        appearance={enabled ? "red" : "base"}
        onPress={enabled ? stop : start}
        lx={{ marginBottom: "s16" }}
      >
        {enabled ? "Stop Contacts validation" : "Start Contacts validation"}
      </Button>

      {enabled ? <DeviceIntentExecutor sourceFlow="debug" {...executorProps} /> : null}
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
});
