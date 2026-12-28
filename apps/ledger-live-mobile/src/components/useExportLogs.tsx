import { useCallback, useRef } from "react";
import Share from "react-native-share";
import { File, Paths } from "expo-file-system";
import logger from "../logger";
import logReport from "../log-report";
import getFullAppVersion from "~/logic/version";
import { getEnv } from "@shared/env";
import { sendFile } from "~/e2e/bridge/client";
import { leaveAppFor } from "LLM/features/AppLock/adapters/appVisibility";
import Config from "react-native-config";

const getJSONStringifyReplacer: () => (key: string, value: unknown) => unknown = () => {
  const ancestors: unknown[] = [];
  return function (_: string, value: unknown): unknown {
    // format Uint8Array values to more readable format
    if (value instanceof Uint8Array) {
      const bytesHex = Array.from(value).map(x => x.toString(16).padStart(2, "0"));
      return {
        hex: "0x" + bytesHex.join(""),
        readableHex: bytesHex.join(" "),
        value: value.toString(),
      };
    }

    // format circular references to "[Circular]"
    // Taken from https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors/Cyclic_object_value#circular_references
    if (typeof value !== "object" || value === null) {
      return value;
    }
    // `this` is the object that value is contained in,
    // i.e., its direct parent.
    // @ts-expect-error explained up
    while (ancestors.length > 0 && ancestors.at(-1) !== (this as unknown)) {
      ancestors.pop();
    }
    if (ancestors.includes(value)) {
      return "[Circular]";
    }
    ancestors.push(value);
    return value;
  };
};

export default function useExportLogs() {
  const isExportingRef = useRef(false);

  return useCallback(async () => {
    // Prevent concurrent exports
    if (isExportingRef.current) {
      return;
    }

    isExportingRef.current = true;

    try {
      const logs = logReport.getLogs();
      const serialized = JSON.stringify(logs, getJSONStringifyReplacer(), 2);

      const version = getFullAppVersion(undefined, undefined, "-");
      const date = new Date().toISOString().split("T")[0];

      const humanReadableName = `ledgerwallet-mob-${version}-${date}-logs.txt`;
      const file = new File(Paths.document, humanReadableName);

      file.create({ overwrite: true });
      file.write(serialized);

      const options = {
        failOnCancel: false,
        saveToFiles: true,
        type: "text/plain",
        url: file.uri,
      };

      if (getEnv("DETOX") || Config.E2E) {
        const fileContent = await file.base64();
        sendFile({ fileName: "ledgerwallet-logs.txt", fileContent });
      } else {
        await leaveAppFor(() => Share.open(options));
      }
    } catch (err) {
      if ((err as { error?: { code?: string } })?.error?.code !== "ECANCELLED500") {
        logger.critical(err as Error);
      }
    } finally {
      isExportingRef.current = false;
    }
  }, []);
}
