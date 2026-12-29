import type { EnrollmentChannelWebSocket } from "@ledgerhq/agent-intent-sdk";

type SocketEvents = { open: []; error: []; close: []; message: [{ data: unknown }] };
type Listeners = { [Type in keyof SocketEvents]: Array<(...args: SocketEvents[Type]) => void> };

class RelaySocket implements EnrollmentChannelWebSocket {
  peer: RelaySocket | undefined;
  closed = false;
  private readonly listeners: Listeners = { open: [], error: [], close: [], message: [] };

  addEventListener(type: keyof SocketEvents, listener: (event: { data: unknown }) => void): void {
    this.listeners[type].push(listener as () => void);
  }

  open(): void {
    queueMicrotask(() => this.listeners.open.forEach(listener => listener()));
  }

  send(data: string): void {
    const { peer } = this;
    queueMicrotask(() => peer?.listeners.message.forEach(listener => listener({ data })));
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    queueMicrotask(() => this.listeners.close.forEach(listener => listener()));
    this.peer?.close();
  }
}

export function createInMemoryRelay() {
  let host: RelaySocket | undefined;
  let candidate: RelaySocket | undefined;

  const pair = () => {
    if (!host || host.closed || !candidate || candidate.peer) return;
    host.peer = candidate;
    candidate.peer = host;
    candidate.open();
  };

  return {
    connectHost: (): EnrollmentChannelWebSocket => {
      host = new RelaySocket();
      host.open();
      pair();
      return host;
    },
    connectCandidate: (): EnrollmentChannelWebSocket => {
      candidate = new RelaySocket();
      pair();
      return candidate;
    },
  };
}
