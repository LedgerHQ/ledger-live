import type { Transport, TransportProtocol } from "@devtools/transport";
import { MAX_KEPT_CHARS, MAX_KEPT_LOGS, RENEW_INTERVAL_MS } from "./limits";
import { LOGS_PAYLOAD_KINDS, LogsSchemas, type LogsMessages } from "./messages";

/** `waiting` lasts as long as the app does not answer, which an app without this protocol never does. */
export type RemoteLogsStatus = "disconnected" | "waiting" | "live";

export type RemoteLogsSnapshot = Readonly<{
  status: RemoteLogsStatus;
  /** Newest first. They stay until the next backlog: the app may be lost, or its tool paused, meanwhile. */
  logs: readonly unknown[];
}>;

/** The logs of the connected app, streamed only while there is a subscriber. */
export type RemoteLogs = {
  getSnapshot(): RemoteLogsSnapshot;
  subscribe(onChange: () => void): () => void;
};

type ReceivedLog = { log: unknown; chars: number };

function parseLogs(texts: readonly string[]): ReceivedLog[] {
  return texts.flatMap(text => {
    try {
      return [{ log: JSON.parse(text), chars: text.length }];
    } catch {
      return [];
    }
  });
}

function keepNewest(newestFirst: ReceivedLog[]): ReceivedLog[] {
  let chars = 0;
  const firstExcess = newestFirst.findIndex((received, index) => {
    chars += received.chars;
    return index >= MAX_KEPT_LOGS || chars > MAX_KEPT_CHARS;
  });
  return firstExcess === -1 ? newestFirst : newestFirst.slice(0, firstExcess);
}

function createSubscriptionId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

export function createLogsToolProtocol(): {
  protocol: TransportProtocol<LogsMessages>;
  remoteLogs: RemoteLogs;
} {
  const listeners = new Set<() => void>();
  let transport: Transport<LogsMessages> | undefined;
  let subscriptionId: string | undefined;
  let renewTimer: ReturnType<typeof setInterval> | undefined;
  let received: ReceivedLog[] = [];
  let snapshot: RemoteLogsSnapshot = { status: "disconnected", logs: [] };

  const update = (status: RemoteLogsStatus, next: ReceivedLog[]) => {
    received = keepNewest(next);
    snapshot = { status, logs: received.map(({ log }) => log) };
    listeners.forEach(onChange => onChange());
  };

  const start = () => {
    const id = createSubscriptionId();
    subscriptionId = id;
    const subscribe = () => transport?.send("LogsMessages:subscribe", { subscriptionId: id });
    update("waiting", received);
    subscribe();
    renewTimer = setInterval(subscribe, RENEW_INTERVAL_MS);
  };

  const forgetSubscription = () => {
    clearInterval(renewTimer);
    renewTimer = undefined;
    subscriptionId = undefined;
  };

  const stop = () => {
    if (subscriptionId) transport?.send("LogsMessages:unsubscribe", { subscriptionId });
    forgetSubscription();
    if (transport) update("waiting", received);
  };

  const protocol: TransportProtocol<LogsMessages> = {
    unrecordedKinds: LOGS_PAYLOAD_KINDS,

    onOpen(openTransport) {
      transport = openTransport;
      if (listeners.size > 0) start();
      else update("waiting", received);
    },

    onReceive(kind, payload) {
      switch (kind) {
        case "LogsMessages:backlog": {
          const message = LogsSchemas["LogsMessages:backlog"].safeParse(payload);
          if (!message.success || message.data.subscriptionId !== subscriptionId) break;
          update("live", parseLogs(message.data.logs));
          break;
        }
        case "LogsMessages:batch": {
          if (snapshot.status !== "live") break;
          const message = LogsSchemas["LogsMessages:batch"].safeParse(payload);
          if (message.success) update("live", [...parseLogs(message.data.logs), ...received]);
          break;
        }
      }
    },

    onClose() {
      transport = undefined;
      forgetSubscription();
      update("disconnected", received);
    },
  };

  const remoteLogs: RemoteLogs = {
    getSnapshot: () => snapshot,
    subscribe(onChange) {
      listeners.add(onChange);
      if (listeners.size === 1 && transport) start();
      return () => {
        if (listeners.delete(onChange) && listeners.size === 0) stop();
      };
    },
  };

  return { protocol, remoteLogs };
}
