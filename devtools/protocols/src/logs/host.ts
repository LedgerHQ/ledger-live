import type { Transport, TransportProtocol } from "@devtools/transport";
import {
  BATCH_INTERVAL_MS,
  MAX_BACKLOG_CHARS,
  MAX_BACKLOG_LOGS,
  MAX_MESSAGE_CHARS,
  MAX_MESSAGE_LOGS,
  SUBSCRIPTION_TTL_MS,
} from "./limits";
import { LOGS_PAYLOAD_KINDS, LogsSchemas, type LogsMessages } from "./messages";
import { serializeLog } from "./serializeLog";

export type HostLogs = {
  /** The logs the app keeps, newest first. */
  getLogs(): readonly unknown[];
  /** Calls back with each new log. */
  subscribe(onLog: (log: unknown) => void): () => void;
};

function serializeNewest(
  newestFirst: readonly unknown[],
  maxLogs: number,
  maxChars: number,
): string[] {
  const serialized: string[] = [];
  let chars = 0;
  for (const log of newestFirst.slice(0, maxLogs)) {
    const text = serializeLog(log);
    chars += text.length;
    if (chars > maxChars) break;
    serialized.push(text);
  }
  return serialized;
}

/** Dated now, so it goes first: logs are newest first. */
function serializeNotice(message: string): string {
  return serializeLog({
    type: "devtools",
    level: "warn",
    timestamp: new Date().toISOString(),
    message,
  });
}

/** Streams the app's logs to the subscribed tools, and does nothing while there is none. */
export function createLogsHostProtocol(logs: HostLogs): TransportProtocol<LogsMessages> {
  const subscriptions = new Map<string, ReturnType<typeof setTimeout>>();
  let transport: Transport<LogsMessages> | undefined;
  let stopListening: (() => void) | undefined;
  let batchTimer: ReturnType<typeof setTimeout> | undefined;
  let pending: unknown[] = [];
  let skipped = 0;
  let isStreaming = false;

  /** A log written while streaming would stream itself, forever. */
  const withoutFeedback = (stream: () => void) => {
    isStreaming = true;
    try {
      stream();
    } finally {
      isStreaming = false;
    }
  };

  const flush = () => {
    clearTimeout(batchTimer);
    batchTimer = undefined;
    if (pending.length === 0) return;
    const newestFirst = pending;
    pending = [];
    withoutFeedback(() => {
      const batch = serializeNewest(newestFirst, MAX_MESSAGE_LOGS, MAX_MESSAGE_CHARS);
      skipped += newestFirst.length - batch.length;
      if (skipped > 0) {
        batch.unshift(
          serializeNotice(`${skipped} logs skipped: the app logs faster than DevTools streams`),
        );
      }
      skipped = 0;
      transport?.send("LogsMessages:batch", { logs: batch });
    });
  };

  const onLog = (log: unknown) => {
    if (isStreaming) return;
    pending.unshift(log);
    if (pending.length > MAX_MESSAGE_LOGS) {
      pending.pop();
      skipped++;
    }
    batchTimer ??= setTimeout(flush, BATCH_INTERVAL_MS);
  };

  const stop = () => {
    stopListening?.();
    stopListening = undefined;
    clearTimeout(batchTimer);
    batchTimer = undefined;
    pending = [];
    skipped = 0;
  };

  const drop = (subscriptionId: string) => {
    clearTimeout(subscriptions.get(subscriptionId));
    subscriptions.delete(subscriptionId);
    if (subscriptions.size === 0) stop();
  };

  const subscribe = (subscriptionId: string) => {
    const isRenewal = subscriptions.has(subscriptionId);
    clearTimeout(subscriptions.get(subscriptionId));
    subscriptions.set(
      subscriptionId,
      setTimeout(() => drop(subscriptionId), SUBSCRIPTION_TTL_MS),
    );
    if (isRenewal) return;
    flush();
    stopListening ??= logs.subscribe(onLog);
    withoutFeedback(() => {
      const kept = logs.getLogs();
      const backlog = serializeNewest(kept, MAX_BACKLOG_LOGS, MAX_BACKLOG_CHARS);
      const missing = kept.length - backlog.length;
      if (missing > 0) backlog.unshift(serializeNotice(`${missing} older logs not sent`));
      transport?.send("LogsMessages:backlog", { subscriptionId, logs: backlog });
    });
  };

  return {
    unrecordedKinds: LOGS_PAYLOAD_KINDS,

    onOpen(openTransport) {
      transport = openTransport;
    },

    onReceive(kind, payload) {
      switch (kind) {
        case "LogsMessages:subscribe": {
          const message = LogsSchemas["LogsMessages:subscribe"].safeParse(payload);
          if (message.success) subscribe(message.data.subscriptionId);
          break;
        }
        case "LogsMessages:unsubscribe": {
          const message = LogsSchemas["LogsMessages:unsubscribe"].safeParse(payload);
          if (message.success) drop(message.data.subscriptionId);
          break;
        }
      }
    },

    onClose() {
      transport = undefined;
      subscriptions.forEach(expiry => clearTimeout(expiry));
      subscriptions.clear();
      stop();
    },
  };
}
