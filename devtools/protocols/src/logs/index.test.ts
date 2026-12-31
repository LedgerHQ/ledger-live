import type { Envelope, Transport } from "@devtools/transport";
import {
  BATCH_INTERVAL_MS,
  MAX_BACKLOG_CHARS,
  MAX_BACKLOG_LOGS,
  MAX_KEPT_LOGS,
  MAX_MESSAGE_CHARS,
  MAX_MESSAGE_LOGS,
  RENEW_INTERVAL_MS,
  SUBSCRIPTION_TTL_MS,
} from "./limits";
import { createLogsHostProtocol, createLogsToolProtocol, type LogsMessages } from ".";

type Message = { kind: keyof LogsMessages; payload: unknown };
type Protocol = ReturnType<typeof createLogsHostProtocol>;

function createApp(initialLogs: unknown[] = []) {
  const logs = [...initialLogs];
  const listeners = new Set<(log: unknown) => void>();
  return {
    write(log: unknown) {
      logs.unshift(log);
      listeners.forEach(onLog => onLog(log));
    },
    isListenedTo: () => listeners.size > 0,
    logs: {
      getLogs: () => logs,
      subscribe(onLog: (log: unknown) => void) {
        listeners.add(onLog);
        return () => listeners.delete(onLog);
      },
    },
  };
}

function deliver(protocol: Protocol, { kind, payload }: Message) {
  const wirePayload = JSON.parse(JSON.stringify(payload));
  const env: Envelope<LogsMessages> = {
    id: "id",
    seq: 1,
    ts: 0,
    origin: "peer",
    kind,
    payload: wirePayload,
  };
  protocol.onReceive(kind, wirePayload, env);
}

function createTransport(onSend: (message: Message) => void): Transport<LogsMessages> {
  return {
    connect: jest.fn(),
    disconnect: jest.fn(),
    setUrl: jest.fn(),
    getState: jest.fn(),
    subscribe: jest.fn(),
    send(kind, payload) {
      onSend({ kind, payload });
      return { id: "id", seq: 1, ts: 0, origin: "test", kind, payload };
    },
  };
}

/** One host and any number of tools, with the fan-out of the relay. */
function createRelay(app = createApp()) {
  const host = createLogsHostProtocol(app.logs);
  const tools = new Set<Protocol>();
  const sentByHost: Message[] = [];
  const sentByTools: Message[] = [];

  const connectHost = () =>
    host.onOpen?.(
      createTransport(message => {
        sentByHost.push(message);
        tools.forEach(tool => deliver(tool, message));
      }),
    );
  const connectTool = (tool: Protocol) => {
    tools.add(tool);
    tool.onOpen?.(
      createTransport(message => {
        sentByTools.push(message);
        deliver(host, message);
      }),
    );
  };
  const disconnectTool = (tool: Protocol) => {
    tools.delete(tool);
    tool.onClose?.();
  };
  const createTool = () => {
    const tool = createLogsToolProtocol();
    connectTool(tool.protocol);
    return tool;
  };

  connectHost();
  return {
    app,
    host,
    sentByHost,
    sentByTools,
    connectHost,
    connectTool,
    disconnectTool,
    createTool,
  };
}

const kindsOf = (messages: Message[]) => messages.map(({ kind }) => kind);
const messagesOf = (logs: readonly unknown[]) => logs.map(log => Object(log).message);
const noop = () => {};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("logs protocol", () => {
  it("should neither listen to the app nor send anything without a subscriber", () => {
    const { app, sentByHost, createTool } = createRelay(createApp([{ message: "old" }]));
    createTool();

    app.write({ message: "new" });
    jest.advanceTimersByTime(BATCH_INTERVAL_MS);

    expect(app.isListenedTo()).toBe(false);
    expect(sentByHost).toEqual([]);
  });

  it("should send the backlog on subscribe, newest first", () => {
    const { createTool } = createRelay(createApp([{ message: "b" }, { message: "a" }]));
    const { remoteLogs } = createTool();
    const onChange = jest.fn();

    remoteLogs.subscribe(onChange);

    expect(remoteLogs.getSnapshot()).toEqual({
      status: "live",
      logs: [{ message: "b" }, { message: "a" }],
    });
    expect(onChange).toHaveBeenCalled();
  });

  it("should answer an app without logs with an empty backlog", () => {
    const { remoteLogs } = createRelay().createTool();
    remoteLogs.subscribe(noop);
    expect(remoteLogs.getSnapshot()).toEqual({ status: "live", logs: [] });
  });

  it("should send new logs in one batch per interval", () => {
    const { app, sentByHost, createTool } = createRelay(createApp([{ message: "a" }]));
    const { remoteLogs } = createTool();
    remoteLogs.subscribe(noop);

    app.write({ message: "b" });
    app.write({ message: "c" });
    expect(messagesOf(remoteLogs.getSnapshot().logs)).toEqual(["a"]);
    jest.advanceTimersByTime(BATCH_INTERVAL_MS);

    expect(kindsOf(sentByHost)).toEqual(["LogsMessages:backlog", "LogsMessages:batch"]);
    expect(messagesOf(remoteLogs.getSnapshot().logs)).toEqual(["c", "b", "a"]);
  });

  it("should stop listening and sending on unsubscribe, and drop the pending logs", () => {
    const { app, sentByHost, createTool } = createRelay();
    const { remoteLogs } = createTool();
    const unsubscribe = remoteLogs.subscribe(noop);
    app.write({ message: "pending" });

    unsubscribe();
    jest.advanceTimersByTime(BATCH_INTERVAL_MS);

    expect(app.isListenedTo()).toBe(false);
    expect(kindsOf(sentByHost)).toEqual(["LogsMessages:backlog"]);
    expect(remoteLogs.getSnapshot().logs).toEqual([]);
  });

  it("should keep the logs of an app lost during a pause", () => {
    const { disconnectTool, createTool } = createRelay(createApp([{ message: "a" }]));
    const { protocol, remoteLogs } = createTool();
    remoteLogs.subscribe(noop)();

    disconnectTool(protocol);
    remoteLogs.subscribe(noop);

    expect(remoteLogs.getSnapshot()).toEqual({ status: "disconnected", logs: [{ message: "a" }] });
  });

  it.each([
    ["many", 2, 1_000, ""],
    ["large", 5, 100, "x".repeat(9_000)],
  ])("should give back as %s logs after a pause as before", (_what, batches, perBatch, data) => {
    const { app, createTool } = createRelay();
    const { remoteLogs } = createTool();
    const unsubscribe = remoteLogs.subscribe(noop);
    for (let batch = 0; batch < batches; batch++) {
      for (let i = 0; i < perBatch; i++) app.write({ message: `${batch}-${i}`, data });
      jest.advanceTimersByTime(BATCH_INTERVAL_MS);
    }
    const before = remoteLogs.getSnapshot().logs;
    expect(before).toHaveLength(perBatch * batches);

    unsubscribe();
    remoteLogs.subscribe(noop);

    expect(remoteLogs.getSnapshot()).toEqual({ status: "live", logs: before });
  });

  it("should stop when the connection of the app closes", () => {
    const { app, host, createTool } = createRelay();
    createTool().remoteLogs.subscribe(noop);

    host.onClose?.();

    expect(app.isListenedTo()).toBe(false);
    expect(jest.getTimerCount()).toBe(1);
  });

  it("should stop once a tool that vanished without a word no longer renews", () => {
    const { app, createTool, disconnectTool } = createRelay();
    const { protocol, remoteLogs } = createTool();
    remoteLogs.subscribe(noop);

    disconnectTool(protocol);
    jest.advanceTimersByTime(SUBSCRIPTION_TTL_MS);

    expect(app.isListenedTo()).toBe(false);
  });

  it("should keep streaming, without a second backlog, while the tool renews", () => {
    const { app, sentByHost, sentByTools, createTool } = createRelay();
    createTool().remoteLogs.subscribe(noop);

    jest.advanceTimersByTime(SUBSCRIPTION_TTL_MS * 3);

    expect(app.isListenedTo()).toBe(true);
    expect(sentByTools.length).toBeGreaterThan((SUBSCRIPTION_TTL_MS * 2) / RENEW_INTERVAL_MS);
    expect(kindsOf(sentByHost)).toEqual(["LogsMessages:backlog"]);
  });

  it("should subscribe again on reconnect, replace the logs, and keep them meanwhile", () => {
    const { app, connectTool, disconnectTool, createTool } = createRelay(
      createApp([{ message: "a" }]),
    );
    const { protocol, remoteLogs } = createTool();
    remoteLogs.subscribe(noop);

    disconnectTool(protocol);
    expect(remoteLogs.getSnapshot()).toEqual({ status: "disconnected", logs: [{ message: "a" }] });
    app.write({ message: "b" });
    connectTool(protocol);

    expect(remoteLogs.getSnapshot().status).toBe("live");
    expect(messagesOf(remoteLogs.getSnapshot().logs)).toEqual(["b", "a"]);
  });

  it("should keep the last logs of a lost app through a pause", () => {
    const { disconnectTool, createTool } = createRelay(createApp([{ message: "a" }]));
    const { protocol, remoteLogs } = createTool();
    const unsubscribe = remoteLogs.subscribe(noop);
    disconnectTool(protocol);

    unsubscribe();
    remoteLogs.subscribe(noop);

    expect(remoteLogs.getSnapshot()).toEqual({ status: "disconnected", logs: [{ message: "a" }] });
  });

  it("should keep the logs of a lost app, even through a pause, until an app answers", () => {
    const { disconnectTool, createTool } = createRelay(createApp([{ message: "a" }]));
    const { protocol, remoteLogs } = createTool();
    const unsubscribe = remoteLogs.subscribe(noop);

    disconnectTool(protocol);
    protocol.onOpen?.(createTransport(noop));
    expect(remoteLogs.getSnapshot()).toEqual({ status: "waiting", logs: [{ message: "a" }] });

    unsubscribe();
    remoteLogs.subscribe(noop);
    expect(remoteLogs.getSnapshot()).toEqual({ status: "waiting", logs: [{ message: "a" }] });

    disconnectTool(protocol);
    createRelay(createApp([{ message: "next app" }])).connectTool(protocol);
    expect(remoteLogs.getSnapshot()).toEqual({ status: "live", logs: [{ message: "next app" }] });
  });

  it("should serve a second tool without repeating logs to the first", () => {
    const { app, createTool } = createRelay(createApp([{ message: "a" }]));
    const first = createTool().remoteLogs;
    const unsubscribeFirst = first.subscribe(noop);
    app.write({ message: "b" });

    const second = createTool().remoteLogs;
    second.subscribe(noop);
    app.write({ message: "c" });
    unsubscribeFirst();
    jest.advanceTimersByTime(BATCH_INTERVAL_MS);

    expect(messagesOf(first.getSnapshot().logs)).toEqual(["b", "a"]);
    expect(messagesOf(second.getSnapshot().logs)).toEqual(["c", "b", "a"]);
  });

  it("should not stream the logs that streaming writes", () => {
    const app = createApp();
    const host = createLogsHostProtocol(app.logs);
    const send = jest.fn(() => app.write({ message: "socket: message sent" }));
    host.onOpen?.(createTransport(send));
    deliver(host, { kind: "LogsMessages:subscribe", payload: { subscriptionId: "s" } });

    app.write({ message: "a" });
    jest.advanceTimersByTime(BATCH_INTERVAL_MS * 10);

    expect(send).toHaveBeenCalledTimes(2);
  });

  it("should bound the backlog by count and by size, and say what is missing", () => {
    const many = Array.from({ length: MAX_BACKLOG_LOGS + 5 }, (_, i) => ({ message: `${i}` }));
    const byCount = createRelay(createApp(many)).createTool().remoteLogs;
    byCount.subscribe(noop);
    const received = messagesOf(byCount.getSnapshot().logs);
    expect(received).toHaveLength(MAX_KEPT_LOGS);
    expect(received.slice(0, 2)).toEqual(["5 older logs not sent", "0"]);

    const big = Array.from({ length: 200 }, () => ({ message: "x".repeat(40_000) }));
    const { sentByHost, createTool } = createRelay(createApp(big));
    createTool().remoteLogs.subscribe(noop);
    const size = JSON.stringify(sentByHost).length;
    expect(size).toBeGreaterThan(MAX_BACKLOG_CHARS / 2);
    expect(size).toBeLessThan(MAX_BACKLOG_CHARS * 1.1);
  });

  it("should send the older logs after one with an oversized type", () => {
    const oversized = { type: "x".repeat(MAX_MESSAGE_CHARS + 1), message: "newest" };
    const { remoteLogs } = createRelay(createApp([oversized, { message: "older" }])).createTool();
    remoteLogs.subscribe(noop);
    expect(messagesOf(remoteLogs.getSnapshot().logs)).toEqual(["newest", "older"]);
  });

  it("should say how many logs a burst skipped", () => {
    const { app, createTool } = createRelay();
    const { remoteLogs } = createTool();
    remoteLogs.subscribe(noop);

    for (let i = 0; i < MAX_MESSAGE_LOGS + 7; i++) app.write({ message: `${i}` });
    jest.advanceTimersByTime(BATCH_INTERVAL_MS);

    const messages = messagesOf(remoteLogs.getSnapshot().logs);
    expect(messages).toHaveLength(MAX_MESSAGE_LOGS + 1);
    expect(messages[0]).toMatch(/^7 logs skipped/);
    expect(messages[1]).toBe(`${MAX_MESSAGE_LOGS + 6}`);
  });

  it("should bound what the tool keeps", () => {
    const { app, createTool } = createRelay();
    const { remoteLogs } = createTool();
    remoteLogs.subscribe(noop);

    for (let batch = 0; batch < 5; batch++) {
      for (let i = 0; i < MAX_MESSAGE_LOGS; i++) app.write({ message: `${batch}-${i}` });
      jest.advanceTimersByTime(BATCH_INTERVAL_MS);
    }

    const { logs } = remoteLogs.getSnapshot();
    expect(logs).toHaveLength(MAX_KEPT_LOGS);
    expect(messagesOf(logs)[0]).toBe(`4-${MAX_MESSAGE_LOGS - 1}`);
  });

  it("should keep waiting for an app that does not know the protocol", () => {
    const { protocol, remoteLogs } = createLogsToolProtocol();
    protocol.onOpen?.(createTransport(noop));
    remoteLogs.subscribe(noop);

    jest.advanceTimersByTime(RENEW_INTERVAL_MS * 5);

    expect(remoteLogs.getSnapshot()).toEqual({ status: "waiting", logs: [] });
  });

  it("should ignore malformed and foreign messages", () => {
    const { app, host, sentByHost, createTool } = createRelay();
    const { protocol, remoteLogs } = createTool();
    remoteLogs.subscribe(noop);
    sentByHost.length = 0;

    deliver(host, { kind: "LogsMessages:subscribe", payload: { subscriptionId: 1 } });
    deliver(protocol, { kind: "LogsMessages:batch", payload: { logs: [{}] } });
    deliver(protocol, { kind: "LogsMessages:batch", payload: { logs: ["{oops"] } });
    deliver(protocol, {
      kind: "LogsMessages:backlog",
      payload: { subscriptionId: "another tool", logs: ['{"message":"x"}'] },
    });

    expect(sentByHost).toEqual([]);
    expect(app.isListenedTo()).toBe(true);
    expect(remoteLogs.getSnapshot()).toEqual({ status: "live", logs: [] });
  });
});
