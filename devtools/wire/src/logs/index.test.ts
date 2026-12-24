import type { Envelope, MessageMap, TransportProtocol, WebSocketLike } from "@devtools/transport";
import {
  buildCopyStoreProtocol,
  buildLogsHostProtocol,
  buildLogsToolProtocol,
  buildTransport,
  combineProtocols,
} from "..";

jest.useFakeTimers();

type Socket = WebSocketLike & { sent: Envelope<MessageMap>[] };

/** Two sockets joined like the relay does: what one sends, the other receives. */
function createSocketPair() {
  const create = (): Socket => {
    const socket: Socket = {
      sent: [],
      send: data => {
        socket.sent.push(JSON.parse(String(data)));
        const peer = socket === host ? tool : host;
        peer.onmessage?.({ data });
      },
      close: () => socket.onclose?.({}),
      onopen: null,
      onclose: null,
      onerror: null,
      onmessage: null,
    };
    return socket;
  };
  const host = create();
  const tool = create();
  return { host, tool };
}

const createStore = () => ({ getState: () => ({ count: 1 }), dispatch: jest.fn() });
const listener = { startListening: () => () => {} };
const reconnection = { enabled: false };
const hubUrl = "ws://127.0.0.1:9090";

function connect({ isOldHost = false, isOldTool = false } = {}) {
  const sockets = createSocketPair();
  const toolStore = createStore();
  let onLog: (log: unknown) => void = () => {};
  const stopListening = jest.fn();
  const listen = jest.fn((next: (log: unknown) => void) => {
    onLog = next;
    return stopListening;
  });
  const hostStoreProtocol = buildCopyStoreProtocol(createStore(), listener, "host");
  const toolStoreProtocol = buildCopyStoreProtocol(toolStore, listener, "tool");
  const { protocol, remoteLogs } = buildLogsToolProtocol();
  const logsHost = buildLogsHostProtocol({
    getLogs: () => [{ message: "from the backlog" }],
    subscribe: listen,
  });

  const openHost = <M extends MessageMap>(hostProtocol: TransportProtocol<M>) =>
    buildTransport(
      { hubUrl, role: "host", id: "app", reconnection, socketFactory: () => sockets.host },
      hostProtocol,
    ).transport.getState;
  const openTool = <M extends MessageMap>(toolProtocol: TransportProtocol<M>) =>
    buildTransport(
      { hubUrl, role: "tool", id: "web-tools", reconnection, socketFactory: () => sockets.tool },
      toolProtocol,
    );
  const getHostState = isOldHost
    ? openHost(hostStoreProtocol)
    : openHost(combineProtocols(hostStoreProtocol, logsHost));
  if (isOldTool) openTool(toolStoreProtocol);
  else openTool(combineProtocols(toolStoreProtocol, protocol));
  sockets.host.onopen?.({});
  sockets.tool.onopen?.({});

  return {
    sockets,
    getHostState,
    toolStore,
    remoteLogs,
    listen,
    stopListening,
    write: (log: unknown) => onLog(log),
  };
}

const isLogsMessage = ({ kind }: Envelope<MessageMap>) => String(kind).startsWith("LogsMessages:");

describe("logs protocol next to the copy-store one", () => {
  it("sends no log until the tool subscribes, then streams until it leaves", () => {
    const { sockets, getHostState, toolStore, remoteLogs, listen, stopListening, write } =
      connect();
    expect(toolStore.dispatch).toHaveBeenCalled();
    expect(sockets.host.sent.filter(isLogsMessage)).toEqual([]);
    expect(listen).not.toHaveBeenCalled();

    const unsubscribe = remoteLogs.subscribe(jest.fn());
    expect(remoteLogs.getSnapshot()).toEqual({
      status: "live",
      logs: [{ message: "from the backlog" }],
    });

    write({ message: "new" });
    jest.advanceTimersByTime(1_000);
    expect(remoteLogs.getSnapshot().logs).toEqual([
      { message: "new" },
      { message: "from the backlog" },
    ]);
    expect(JSON.stringify(getHostState().history)).not.toContain("from the backlog");

    unsubscribe();
    expect(stopListening).toHaveBeenCalled();
  });

  it("keeps mirroring the store of an app built before the logs protocol", () => {
    const { toolStore, remoteLogs } = connect({ isOldHost: true });
    remoteLogs.subscribe(jest.fn());
    jest.advanceTimersByTime(60_000);

    expect(toolStore.dispatch).toHaveBeenCalled();
    expect(remoteLogs.getSnapshot()).toEqual({ status: "waiting", logs: [] });
  });

  it("never streams to a tool built before the logs protocol", () => {
    const { sockets, toolStore, listen } = connect({ isOldTool: true });
    jest.advanceTimersByTime(60_000);

    expect(toolStore.dispatch).toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
    expect(sockets.host.sent.filter(isLogsMessage)).toEqual([]);
  });
});
