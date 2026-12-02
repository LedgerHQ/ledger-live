import type { DmkLogFormat } from "../../src/pages/logsviewer-apdus/types.ts";

export const DMK_LOG_FORMAT = {
  willSendPrefix: "[will send APDU] ~...> ",
  sentPrefix: "[exchange] => ",
  receivedPrefix: "[exchange] <= ",
  exchangeDataType: "apdu-exchange",
  sendCommandPrefix: "[sendCommand] ",
  sendCommandResult: "[sendCommand] result",
  sendCommandError: "[sendCommand] error",
  actionInput: "[XStateDeviceAction] Input",
  intentCompleted: "Intent completed",
} as const satisfies DmkLogFormat;
