import { z } from "zod";
import { normalizeHex } from "./apdu";
import {
  DMK_LOG_TYPE_PREFIXES,
  DMK_TYPE_TAG_PREFIX,
  LEGACY_CHANNEL,
  LEGACY_LOG_TYPE,
  LEGACY_REQUEST_PREFIX,
  LEGACY_RESPONSE_PREFIX,
  SESSION_CHANNEL_PREFIX,
  TEXT_CHANNEL,
  TRANSPORT_ERROR_LABEL,
} from "./constants";
import type {
  ApduRegistry,
  ApduSourceLog,
  DecodeMode,
  KitResult,
  LogEvent,
  RawExchange,
} from "./types";

type DmkOptions = { tag?: string; timestamp?: number; data?: unknown };

type PendingRequest = {
  hex: string;
  channel: string;
  logIndices: number[];
  time?: number;
  slot: number;
};

type PlacedExchange = { kind: "exchange"; exchange: Omit<RawExchange, "id"> };
type Slot = PlacedExchange | Exclude<LogEvent, { kind: "exchange" }> | undefined;

export type NormalizedLogs = { events: LogEvent[]; mode: DecodeMode };

const optionalString = z.string().optional().catch(undefined);

const dmkOptionsSchema = z.object({
  tag: optionalString,
  timestamp: z.number().optional().catch(undefined),
  data: z.unknown().optional(),
});

const exchangePayloadSchema = z.object({
  type: z.string(),
  sessionId: z.string(),
  apdu: z.string(),
  response: z.string(),
});

const resultPayloadSchema = z.object({
  result: z.discriminatedUnion("status", [
    z.object({ status: z.literal("SUCCESS"), data: z.unknown().optional() }),
    z.object({
      status: z.literal("ERROR"),
      error: z.object({
        _tag: optionalString,
        errorCode: optionalString,
        message: optionalString,
      }),
    }),
  ]),
});

const errorPayloadSchema = z.object({
  err: z.object({ _tag: optionalString, message: optionalString }),
});

const actionInputSchema = z.object({
  input: z.object({
    appName: optionalString,
    command: z.object({ name: z.string() }).optional().catch(undefined),
  }),
});

const COMMAND_IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const FIRST_TAG_SEGMENT = /^\[([^\]]+)\]/;
const DECIMAL_ID = /^\d+$/;
const MIN_RESPONSE_HEX_LENGTH = 4;

export function isDmkLog(entry: { type?: unknown }): boolean {
  const { type } = entry;
  return typeof type === "string" && DMK_LOG_TYPE_PREFIXES.some(prefix => type.startsWith(prefix));
}

function readDmkOptions(data: unknown): DmkOptions | undefined {
  const parsed = dmkOptionsSchema.safeParse(data);
  return parsed.success ? parsed.data : undefined;
}

function validTime(time: number | undefined): number | undefined {
  return time !== undefined && !Number.isNaN(new Date(time).getTime()) ? time : undefined;
}

function parseIsoTime(value: unknown): number | undefined {
  return typeof value === "string" ? validTime(Date.parse(value)) : undefined;
}

function numericId(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  return typeof value === "string" && DECIMAL_ID.test(value) ? Number(value) : undefined;
}

const ORDER_KEYS: ReadonlyArray<(entry: ApduSourceLog) => number | undefined> = [
  entry => numericId(entry.id),
  entry => parseIsoTime(entry.timestamp ?? entry.date),
  entry => validTime(readDmkOptions(entry.data)?.timestamp),
];

function compareEnds(first: ApduSourceLog, last: ApduSourceLog): number {
  for (const key of ORDER_KEYS) {
    const a = key(first);
    const b = key(last);
    if (a !== undefined && b !== undefined && a !== b) return a - b;
  }
  return 0;
}

export function toChronological<T extends ApduSourceLog>(logs: readonly T[]): T[] {
  const copy = logs.slice();
  if (copy.length < 2) return copy;
  return compareEnds(copy[0], copy[copy.length - 1]) < 0 ? copy : copy.reverse();
}

function normalizeResponseHex(value: string): string | undefined {
  const hex = normalizeHex(value);
  return hex !== undefined && hex.length >= MIN_RESPONSE_HEX_LENGTH ? hex : undefined;
}

function toKitResult(result: z.infer<typeof resultPayloadSchema>["result"]): KitResult {
  if (result.status === "SUCCESS") return { status: "SUCCESS", data: result.data };
  const { _tag, errorCode, message } = result.error;
  return { status: "ERROR", tag: _tag, errorCode, message };
}

function transportErrorOf(data: unknown): string {
  const parsed = errorPayloadSchema.safeParse(data);
  if (!parsed.success) return TRANSPORT_ERROR_LABEL;
  return parsed.data.err._tag ?? parsed.data.err.message ?? TRANSPORT_ERROR_LABEL;
}

function hasStructuredExchange(
  logs: readonly ApduSourceLog[],
  format: ApduRegistry["logFormat"],
): boolean {
  return logs.some(entry => {
    if (!isDmkLog(entry)) return false;
    if (typeof entry.message !== "string" || !entry.message.startsWith(format.receivedPrefix)) {
      return false;
    }
    const payload = exchangePayloadSchema.safeParse(readDmkOptions(entry.data)?.data);
    return payload.success && payload.data.type === format.exchangeDataType;
  });
}

export function normalizeLogs(
  chrono: readonly ApduSourceLog[],
  registry: Pick<ApduRegistry, "logFormat" | "logTagApps">,
): NormalizedLogs {
  const format = registry.logFormat;
  const structured = hasStructuredExchange(chrono, format);
  const requestPrefixes = structured
    ? [format.willSendPrefix]
    : [format.willSendPrefix, format.sentPrefix];
  const slots: Slot[] = [];
  const pending: PendingRequest[] = [];
  let textPending: PendingRequest | undefined;
  let legacyPending: PendingRequest | undefined;
  let lastTextResponse: string | undefined;
  let lastSessionChannel: string | undefined;
  let requestSinceExchange = false;

  const emitExchange = (exchange: Omit<RawExchange, "id">) => {
    slots.push({ kind: "exchange", exchange });
    requestSinceExchange = false;
  };

  const reserve = (hex: string, channel: string, entry: ApduSourceLog, time?: number) => {
    slots.push(undefined);
    requestSinceExchange = true;
    return { hex, channel, logIndices: [entry.index], time, slot: slots.length - 1 };
  };

  const settleWithoutResponse = (request: PendingRequest, transportError?: string) => {
    slots[request.slot] = {
      kind: "exchange",
      exchange: {
        channel: request.channel,
        logIndices: request.logIndices,
        time: request.time,
        request: request.hex,
        transportError,
      },
    };
  };

  const kitAppOf = (tag: string | undefined): string | undefined => {
    const segment = FIRST_TAG_SEGMENT.exec(tag ?? "")?.[1];
    return segment !== undefined && Object.hasOwn(registry.logTagApps, segment)
      ? registry.logTagApps[segment]
      : undefined;
  };

  const pushHint = (name: string, logIndex: number) => {
    if (COMMAND_IDENTIFIER.test(name)) slots.push({ kind: "hint", name, logIndex });
  };

  const onRequest = (hex: string, entry: ApduSourceLog, time?: number) => {
    if (structured) {
      pending.push(reserve(hex, lastSessionChannel ?? TEXT_CHANNEL, entry, time));
      return;
    }
    if (textPending?.hex === hex) {
      textPending.logIndices.push(entry.index);
      return;
    }
    if (textPending) settleWithoutResponse(textPending);
    textPending = reserve(hex, TEXT_CHANNEL, entry, time);
  };

  const onStructuredResponse = (entry: ApduSourceLog, payloadData: unknown, time?: number) => {
    const payload = exchangePayloadSchema.safeParse(payloadData);
    if (!payload.success || payload.data.type !== format.exchangeDataType) return;
    const request = normalizeHex(payload.data.apdu);
    const response = normalizeResponseHex(payload.data.response);
    if (request === undefined || response === undefined) return;
    const { sessionId } = payload.data;
    const channel = `${SESSION_CHANNEL_PREFIX}${sessionId}`;
    const matchIndex = pending.findIndex(item => item.hex === request);
    const [match] = matchIndex >= 0 ? pending.splice(matchIndex, 1) : [];
    lastSessionChannel = channel;
    emitExchange({
      channel,
      sessionId,
      logIndices: match ? [...match.logIndices, entry.index] : [entry.index],
      time: match ? match.time : time,
      request,
      response,
    });
  };

  const onTextResponse = (entry: ApduSourceLog, hex: string | undefined, time?: number) => {
    if (hex === undefined) return;
    if (textPending) {
      emitExchange({
        channel: TEXT_CHANNEL,
        logIndices: [...textPending.logIndices, entry.index],
        time: textPending.time,
        request: textPending.hex,
        response: hex,
      });
      textPending = undefined;
    } else if (hex !== lastTextResponse) {
      emitExchange({ channel: TEXT_CHANNEL, logIndices: [entry.index], time, response: hex });
    }
    lastTextResponse = hex;
  };

  const onSendCommandError = (data: unknown, entry: ApduSourceLog) => {
    const request = structured ? pending.pop() : textPending;
    if (!structured) textPending = undefined;
    if (!request) return;
    request.logIndices.push(entry.index);
    settleWithoutResponse(request, transportErrorOf(data));
  };

  const onDmkEntry = (entry: ApduSourceLog) => {
    const message = typeof entry.message === "string" ? entry.message : "";
    const options = readDmkOptions(entry.data);
    const type = String(entry.type);
    const tag = type.startsWith(DMK_TYPE_TAG_PREFIX)
      ? type.slice(DMK_TYPE_TAG_PREFIX.length)
      : options?.tag;
    const time = validTime(options?.timestamp) ?? parseIsoTime(entry.timestamp ?? entry.date);
    const kitApp = kitAppOf(tag);
    if (kitApp !== undefined) slots.push({ kind: "context", kitApp });

    if (message.startsWith(format.receivedPrefix)) {
      if (structured) onStructuredResponse(entry, options?.data, time);
      else
        onTextResponse(
          entry,
          normalizeResponseHex(message.slice(format.receivedPrefix.length)),
          time,
        );
      return;
    }
    const requestPrefix = requestPrefixes.find(prefix => message.startsWith(prefix));
    if (requestPrefix !== undefined) {
      const hex = normalizeHex(message.slice(requestPrefix.length));
      if (hex !== undefined) onRequest(hex, entry, time);
      return;
    }
    if (message === format.sendCommandResult) {
      const parsed = resultPayloadSchema.safeParse(options?.data);
      if (parsed.success && !requestSinceExchange) {
        slots.push({ kind: "result", result: toKitResult(parsed.data.result) });
      }
      return;
    }
    if (message === format.sendCommandError) {
      onSendCommandError(options?.data, entry);
      return;
    }
    if (message.startsWith(format.sendCommandPrefix)) {
      pushHint(message.slice(format.sendCommandPrefix.length), entry.index);
      return;
    }
    if (message === format.actionInput) {
      const parsed = actionInputSchema.safeParse(options?.data);
      if (!parsed.success) return;
      const { appName, command } = parsed.data.input;
      if (appName !== undefined) slots.push({ kind: "context", actionApp: appName });
      if (command !== undefined) pushHint(command.name, entry.index);
      return;
    }
    if (message === format.intentCompleted) slots.push({ kind: "intentEnd" });
  };

  const onLegacyRequest = (hex: string, entry: ApduSourceLog, time?: number) => {
    if (legacyPending) settleWithoutResponse(legacyPending);
    legacyPending = reserve(hex, LEGACY_CHANNEL, entry, time);
  };

  const onLegacyResponse = (hex: string, entry: ApduSourceLog, time?: number) => {
    const response = normalizeResponseHex(hex);
    if (response === undefined) return;
    emitExchange({
      channel: LEGACY_CHANNEL,
      logIndices: legacyPending ? [...legacyPending.logIndices, entry.index] : [entry.index],
      time: legacyPending ? legacyPending.time : time,
      request: legacyPending?.hex,
      response,
    });
    legacyPending = undefined;
  };

  const onLegacyEntry = (entry: ApduSourceLog) => {
    const message = typeof entry.message === "string" ? entry.message.trim() : "";
    const time = parseIsoTime(entry.timestamp ?? entry.date);
    if (message.startsWith(LEGACY_RESPONSE_PREFIX)) {
      onLegacyResponse(message.slice(LEGACY_RESPONSE_PREFIX.length), entry, time);
      return;
    }
    const isRequest = message.startsWith(LEGACY_REQUEST_PREFIX);
    const hex = normalizeHex(isRequest ? message.slice(LEGACY_REQUEST_PREFIX.length) : message);
    if (hex === undefined) return;
    if (isRequest || !legacyPending) onLegacyRequest(hex, entry, time);
    else onLegacyResponse(hex, entry, time);
  };

  for (const entry of chrono) {
    if (isDmkLog(entry)) onDmkEntry(entry);
    else if (entry.type === LEGACY_LOG_TYPE) onLegacyEntry(entry);
  }

  pending.forEach(request => settleWithoutResponse(request));
  if (textPending) settleWithoutResponse(textPending);
  if (legacyPending) settleWithoutResponse(legacyPending);

  let exchangeCount = 0;
  const events = slots.flatMap((slot): LogEvent[] => {
    if (slot === undefined) return [];
    if (slot.kind !== "exchange") return [slot];
    exchangeCount += 1;
    return [{ kind: "exchange", exchange: { id: `x${exchangeCount}`, ...slot.exchange } }];
  });

  return { events, mode: modeOf(events, structured) };
}

function modeOf(events: readonly LogEvent[], structured: boolean): DecodeMode {
  const channels = events.flatMap(event =>
    event.kind === "exchange" ? [event.exchange.channel === LEGACY_CHANNEL] : [],
  );
  const hasLegacy = channels.includes(true);
  const hasDmk = channels.includes(false);
  if (hasLegacy && hasDmk) return "mixed";
  if (hasLegacy) return "legacy";
  if (!hasDmk) return "empty";
  return structured ? "structured" : "text";
}
