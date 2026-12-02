import type { ApduSourceLog } from "../types";
import { LOG_FORMAT_FIXTURE as FORMAT } from "./registryFixture";

export type LogLine = {
  type: string;
  message: string;
  data?: { level: number; tag: string; timestamp?: number; data?: unknown };
};

export const SESSION_TAG = "[DeviceSession]";
export const TRANSPORT_TAG = "[WebHidTransport]";
export const INTENT_QUEUE_TAG = "[IntentQueueService]";
export const BASE_TIME = Date.UTC(2026, 10, 24, 9, 30, 0, 0);
export const STEP_MS = 10;

const DEBUG_LEVEL = 4;

export function dmkLine(tag: string, message: string, data?: unknown): LogLine {
  return { type: `DMK${tag}`, message, data: { level: DEBUG_LEVEL, tag, data } };
}

export function liveDmkLoggerLine(tag: string, message: string, data?: unknown): LogLine {
  return { type: "live-dmk-logger", message, data: { level: DEBUG_LEVEL, tag, data } };
}

export function willSend(apdu: string): LogLine {
  return dmkLine(SESSION_TAG, `${FORMAT.willSendPrefix}${apdu}`);
}

export function transportSent(apdu: string): LogLine {
  return dmkLine(TRANSPORT_TAG, `${FORMAT.sentPrefix}${apdu}`);
}

export function transportReceived(response: string): LogLine {
  return dmkLine(TRANSPORT_TAG, `${FORMAT.receivedPrefix}${response}`);
}

export function textReceived(response: string): LogLine {
  return dmkLine(SESSION_TAG, `${FORMAT.receivedPrefix}${response}`);
}

export function structuredExchange(sessionId: string, apdu: string, response: string): LogLine {
  return dmkLine(SESSION_TAG, `${FORMAT.receivedPrefix}${response}`, {
    type: FORMAT.exchangeDataType,
    sessionId,
    apdu,
    response,
  });
}

export function sentApdu(sessionId: string, apdu: string, response: string): LogLine[] {
  return [willSend(apdu), structuredExchange(sessionId, apdu, response)];
}

export function sendCommand(name: string): LogLine {
  return dmkLine(SESSION_TAG, `${FORMAT.sendCommandPrefix}${name}`);
}

export function commandSuccess(data: unknown): LogLine {
  return dmkLine(SESSION_TAG, FORMAT.sendCommandResult, { result: { status: "SUCCESS", data } });
}

export function commandFailure(error: {
  _tag?: string;
  errorCode?: string;
  message?: string;
}): LogLine {
  return dmkLine(SESSION_TAG, FORMAT.sendCommandResult, { result: { status: "ERROR", error } });
}

export function commandError(err: unknown): LogLine {
  return dmkLine(SESSION_TAG, FORMAT.sendCommandError, { err });
}

export function actionInput(tag: string, input: unknown): LogLine {
  return dmkLine(tag, FORMAT.actionInput, { input });
}

export function intentCompleted(): LogLine {
  return dmkLine(INTENT_QUEUE_TAG, FORMAT.intentCompleted);
}

export function legacyApdu(message: string): LogLine {
  return { type: "apdu", message };
}

export function asciiHex(text: string): string {
  return Array.from(text, char => char.charCodeAt(0).toString(16).padStart(2, "0")).join("");
}

function lengthPrefixed(text: string): string {
  return `${text.length.toString(16).padStart(2, "0")}${asciiHex(text)}`;
}

export function appAndVersionResponse(name: string, version: string): string {
  return `01${lengthPrefixed(name)}${lengthPrefixed(version)}01029000`;
}

export function openAppApdu(name: string): string {
  return `e0d80000${lengthPrefixed(name)}`;
}

function timeAt(position: number): number {
  return BASE_TIME + position * STEP_MS;
}

function withDmkTime(line: LogLine, time: number): LogLine {
  return line.data ? { ...line, data: { ...line.data, timestamp: time } } : line;
}

export function asDesktopExport(lines: readonly LogLine[]): ApduSourceLog[] {
  return lines
    .map((line, position) => {
      const time = timeAt(position);
      return {
        timestamp: new Date(time).toISOString(),
        level: "debug",
        ...withDmkTime(line, time),
      };
    })
    .reverse()
    .map((entry, index) => ({ index, ...entry }));
}

export function asMobileExport(lines: readonly LogLine[]): ApduSourceLog[] {
  return lines
    .map((line, position) => {
      const time = timeAt(position);
      return {
        ...withDmkTime(line, time),
        id: String(position + 1),
        date: new Date(time).toISOString(),
      };
    })
    .reverse()
    .map((entry, index) => ({ index, ...entry }));
}

export function asOldestFirstExport(lines: readonly LogLine[]): ApduSourceLog[] {
  return lines.map((line, index) => {
    const time = timeAt(index);
    return { index, timestamp: new Date(time).toISOString(), ...withDmkTime(line, time) };
  });
}
