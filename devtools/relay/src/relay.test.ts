import { WebSocket } from "ws";
import type { AddressInfo } from "node:net";
import { createRelayHub } from "./relay.ts";
import { createMockLogger, nullLanIp } from "./mocks/index.ts";

type Hub = ReturnType<typeof createRelayHub>;

function waitForListening(hub: Hub): Promise<void> {
  return new Promise(resolve => hub.ws.once("listening", resolve));
}

function waitForOpen(ws: WebSocket): Promise<void> {
  return new Promise((resolve, reject) => {
    ws.once("open", resolve);
    ws.once("error", reject);
  });
}

function waitForMessage(ws: WebSocket): Promise<string> {
  return new Promise(resolve => ws.once("message", data => resolve(data.toString())));
}

function waitForClose(ws: WebSocket): Promise<void> {
  return new Promise(resolve => ws.once("close", resolve));
}

async function open(url: string): Promise<WebSocket> {
  const ws = new WebSocket(url);
  await waitForOpen(ws);
  return ws;
}

describe("relay hub — invalid connections", () => {
  let hub: Hub;
  let base: string;

  beforeEach(async () => {
    hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
    });
    await waitForListening(hub);
    base = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await hub.close();
  });

  it("closes a connection that has no identity query params", async () => {
    const ws = new WebSocket(base);
    await waitForClose(ws);
    expect(ws.readyState).toBe(WebSocket.CLOSED);
  });

  it("closes a connection with an invalid role", async () => {
    const ws = new WebSocket(`${base}/?role=admin&id=app`);
    await waitForClose(ws);
    expect(ws.readyState).toBe(WebSocket.CLOSED);
  });
});

describe("relay hub — message forwarding", () => {
  let hub: Hub;
  let base: string;

  beforeEach(async () => {
    hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
    });
    await waitForListening(hub);
    base = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await hub.close();
  });

  it("forwards a message from tool to host", async () => {
    const host = await open(`${base}/?role=host&id=app`);
    const tool = await open(`${base}/?role=tool&id=web-tools&target=1`);

    const incoming = waitForMessage(host);
    tool.send("hello");
    expect(await incoming).toBe("hello");

    host.close();
    tool.close();
  });

  it("does not crash when a message is sent without a paired peer", async () => {
    const host = await open(`${base}/?role=host&id=app`);
    host.send("undeliverable");
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(host.readyState).toBe(WebSocket.OPEN);
    host.close();
  });

  it("drops messages from a tool with no target", async () => {
    const tool = await open(`${base}/?role=tool&id=orphan`);
    tool.send("nowhere");
    await new Promise<void>(resolve => setImmediate(resolve));
    expect(tool.readyState).toBe(WebSocket.OPEN);
    tool.close();
  });
});

describe("relay hub — close", () => {
  it("terminates all connected clients and resolves", async () => {
    const hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
    });
    await waitForListening(hub);
    const base = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}`;

    const host = await open(`${base}/?role=host&id=app`);
    const closed = waitForClose(host);
    await hub.close();
    await closed;
    expect(host.readyState).toBe(WebSocket.CLOSED);
  });

  it("resolves even when no clients are connected", async () => {
    const hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
    });
    await waitForListening(hub);
    await expect(hub.close()).resolves.toBeUndefined();
  });
});

describe("relay hub — connected apps", () => {
  let hub: Hub;
  let base: string;

  beforeEach(async () => {
    hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
    });
    await waitForListening(hub);
    base = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await hub.close();
  });

  it("lists each app with the id it registered with, so a tool can pair by app", async () => {
    const host = await open(`${base}/?role=host&id=lld&platform=desktop`);
    const tool = new WebSocket(`${base}/?role=tool&id=web-tools`);
    const devices = waitForMessage(tool);
    await waitForOpen(tool);

    expect(await devices).toContain('{"id":"1","appId":"lld","name":"lld desktop"}');

    host.close();
    tool.close();
  });
});

describe("relay hub — idle timeout", () => {
  const IDLE_TIMEOUT_MS = 150;
  let hub: Hub;
  let base: string;
  let stopped: Promise<void>;
  let isStopped: boolean;

  beforeEach(async () => {
    hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
      idleTimeoutMs: IDLE_TIMEOUT_MS,
    });
    isStopped = false;
    stopped = new Promise(resolve =>
      hub.ws.once("close", () => {
        isStopped = true;
        resolve();
      }),
    );
    await waitForListening(hub);
    base = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    if (!isStopped) await hub.close();
  });

  it("GIVEN only an app is connected, WHEN the timeout passes, THEN it should stop", async () => {
    // GIVEN
    const host = await open(`${base}/?role=host&id=lld`);
    const disconnected = waitForClose(host);

    // WHEN
    await stopped;

    // THEN
    await disconnected;
    expect(host.readyState).toBe(WebSocket.CLOSED);
  });

  it("GIVEN a connected tool, WHEN the timeout passes, THEN it should stop only after the tool leaves", async () => {
    // GIVEN
    const tool = await open(`${base}/?role=tool&id=web-tools`);

    // WHEN
    await new Promise(resolve => setTimeout(resolve, IDLE_TIMEOUT_MS * 2));

    // THEN
    expect(isStopped).toBe(false);
    tool.close();
    await stopped;
    expect(isStopped).toBe(true);
  });
});

describe("relay hub — web page origin", () => {
  let hub: Hub;
  let base: string;

  beforeEach(async () => {
    hub = createRelayHub({
      port: 0,
      host: "127.0.0.1",
      logger: createMockLogger(),
      getLanIp: nullLanIp,
      allowedOrigins: ["https://tools.example"],
    });
    await waitForListening(hub);
    base = `ws://127.0.0.1:${(hub.ws.address() as AddressInfo).port}/?role=tool&id=web-tools`;
  });

  afterEach(async () => {
    await hub.close();
  });

  it("GIVEN a foreign web page, WHEN it connects, THEN it should be closed without any message", async () => {
    // GIVEN
    const page = new WebSocket(base, { origin: "https://evil.example" });
    const onMessage = jest.fn();
    page.on("message", onMessage);

    // WHEN
    await waitForClose(page);

    // THEN
    expect(onMessage).not.toHaveBeenCalled();
  });

  it.each(["http://localhost:3000", "https://tools.example"])(
    "GIVEN a page from %s, WHEN it connects, THEN it should receive the connected apps",
    async origin => {
      // GIVEN
      const page = new WebSocket(base, { origin });

      // WHEN
      const devices = await waitForMessage(page);

      // THEN
      expect(devices).toContain("RetrieveConnectedDevicesMessages:devices");
    },
  );
});

describe("relay hub — network client origin", () => {
  const LAN_IP = "192.168.1.10";
  let hub: Hub;

  afterEach(async () => {
    await hub.close();
  });

  it("GIVEN a phone on the Wi-Fi with a valid token, WHEN it connects, THEN its origin should not be checked", async () => {
    // GIVEN
    const logger = createMockLogger();
    hub = createRelayHub({ port: 0, host: "127.0.0.1", logger, getLanIp: () => LAN_IP });
    await waitForListening(hub);
    hub.ws.prependListener("connection", (_socket, req) =>
      Object.defineProperty(req.socket, "remoteAddress", { value: LAN_IP }),
    );
    const bootLogs = jest.mocked(logger.log).mock.calls.flat().join();
    const token = /token=(\w+)/.exec(bootLogs)?.[1];
    const { port } = hub.ws.address() as AddressInfo;

    // WHEN
    const phone = new WebSocket(`ws://127.0.0.1:${port}/?role=tool&id=lwm&token=${token}`, {
      origin: `http://${LAN_IP}:9090`,
    });
    const devices = await Promise.race([waitForMessage(phone), waitForClose(phone)]);

    // THEN
    expect(devices).toContain("RetrieveConnectedDevicesMessages:devices");
  });
});
