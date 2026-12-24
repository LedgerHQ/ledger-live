import type {
  ConnectionStatus,
  Envelope,
  MessageMap,
  Transport,
  TransportConfig,
  TransportProtocol,
  TransportState,
  WebSocketLike,
} from "./types.ts";

import { createSocketFactory } from "./socketFactory.ts";
import { createTimer } from "./timer.ts";
import { createEnvelope } from "./envelope.ts";

const STABLE_CONNECTION_MS = 5000;

const isEnvelope = <M extends MessageMap>(value: unknown): value is Envelope<M> =>
  typeof value === "object" && value !== null && "kind" in value && "payload" in value;

export function createTransport<M extends MessageMap>(
  config: TransportConfig,
  protocol: TransportProtocol<M>,
): Transport<M> {
  const factory = config.socketFactory ?? createSocketFactory();
  const historyLimit = config.historyLimit ?? 500;
  const unrecordedKinds = new Set<PropertyKey>(protocol.unrecordedKinds);

  const timerConfig = {
    enabled: config.reconnection?.enabled ?? true,
    delay: config.reconnection?.delay ?? 1000,
    maxDelay: config.reconnection?.maxDelay ?? 30000,
    factor: config.reconnection?.factor ?? 1.5,
    maxAttempts: config.reconnection?.maxAttempts ?? 20,
    ...config.reconnection,
  };

  const timer = createTimer(timerConfig, () => {
    transport.connect();
  });

  // --- private state: the transport owns all of this ---
  let socket: WebSocketLike | null = null;
  let status: ConnectionStatus = "idle";
  let url = config.url;
  let origin = config.origin;
  let seq = 0;
  let lastError: Error | undefined;
  let openedAt: number | undefined;
  let history: ReadonlyArray<Envelope<M>> = [];
  const listeners = new Set<() => void>();

  function buildSnapshot(): TransportState<M> {
    return {
      status,
      url,
      origin,
      history,
      lastError,
    };
  }

  let snapshot: TransportState<M> = buildSnapshot();

  function emit() {
    snapshot = buildSnapshot();
    listeners.forEach(fn => fn());
  }

  function setStatus(next: ConnectionStatus) {
    status = next;
    emit();
  }

  /** A connection the relay drops right after the upgrade (bad token or identity) keeps counting attempts. */
  function scheduleReconnect() {
    const wasStable = openedAt !== undefined && Date.now() - openedAt >= STABLE_CONNECTION_MS;
    openedAt = undefined;
    if (wasStable) timer.reset();
    timer.start();
  }

  function record(env: Envelope<M>) {
    if (unrecordedKinds.has(env.kind)) return;
    if (historyLimit > 0) history = [...history, env].slice(-historyLimit);
    emit();
  }

  const transport: Transport<M> = {
    connect() {
      if (socket) return;
      lastError = undefined;
      setStatus("connecting");
      timer.start();
      try {
        const s = factory(url, config.wsSubProtocols);
        socket = s;
        s.onopen = () => {
          if (socket !== s) return;
          timer.stop();
          openedAt = Date.now();
          setStatus("open");
          protocol.onOpen?.(transport);
        };
        s.onmessage = e => {
          if (socket !== s) return;
          try {
            const parsed = JSON.parse(String(e.data));
            if (!isEnvelope<M>(parsed)) throw new Error("websocket message has invalid shape");
            const env = parsed;
            record(env);
            protocol.onReceive(env.kind, env.payload, env);
          } catch (err) {
            const error = new Error("websocket message parse error", { cause: err });
            lastError = error;
            socket = null;
            s.close();
            setStatus("error");
            protocol.onError?.(error);
            protocol.onClose?.();
          }
        };
        s.onerror = () => {
          if (socket !== s) return;
          socket = null;
          s.close();

          lastError = new Error("websocket error");
          setStatus("error");
          protocol.onError?.(lastError);
          protocol.onClose?.();
          scheduleReconnect();
        };
        s.onclose = () => {
          if (socket !== s) return;
          socket = null;
          setStatus("closed");
          protocol.onClose?.();
          scheduleReconnect();
        };
      } catch (err) {
        lastError = new Error("websocket connection error", { cause: err });
        setStatus("error");
        protocol.onError?.(lastError);
        protocol.onClose?.();
        timer.start();
      }
    },

    disconnect() {
      const local = socket;
      socket = null;
      openedAt = undefined;
      local?.close();
      setStatus("closed");
      protocol.onClose?.();
      timer.stop();
    },

    send<K extends keyof M>(kind: K, payload: M[K]): Envelope<M, K> {
      if (status !== "open") {
        throw new Error("transport is not open");
      }
      const env = createEnvelope<M, K>(config.origin, ++seq, kind, payload);
      socket?.send(JSON.stringify(env));
      record(env);
      return env;
    },

    setUrl(next: string) {
      url = next;
      transport.disconnect();
      transport.connect();
    },

    getState() {
      return snapshot;
    },

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  return transport;
}
