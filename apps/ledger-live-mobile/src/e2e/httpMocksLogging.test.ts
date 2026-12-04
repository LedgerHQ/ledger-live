import { http, HttpResponse } from "msw";
import { applyHttpHandlers, applyHttpMocks } from "./httpMocks";
import { appNetworkLogStore } from "./appNetworkLogStore";

const originalWebSocket = globalThis.WebSocket;

const logRequest = (url: string) =>
  appNetworkLogStore.addNetworkLog({
    timestamp: "2026-12-04T10:00:00.000Z",
    method: "GET",
    url,
    transport: "fetch",
  });

describe("applyHttpMocks and the network log", () => {
  it("lets the log tell the request a rule answered from one that reached the network", async () => {
    applyHttpMocks([{ url: "https://mocked.test/v1/assets", json: { ok: true } }]);

    await fetch("https://mocked.test/v1/assets?apiKey=secret");
    await fetch("http://127.0.0.1:1/unmocked").catch(() => undefined);
    logRequest("https://mocked.test/v1/assets");
    logRequest("http://127.0.0.1:1/unmocked");

    const [unmocked, mocked] = appNetworkLogStore.getNetworkLogs();
    expect(mocked.mocked).toBe(true);
    expect(unmocked.mocked).toBe(false);
    expect(JSON.stringify(appNetworkLogStore.getSummary())).not.toContain("secret");
  });

  it("leaves the global WebSocket alone so sockets opened after boot still work", () => {
    applyHttpMocks([{ url: "https://mocked.test/v1/other", json: {} }]);

    expect(globalThis.WebSocket).toBe(originalWebSocket);
  });

  it("serves ready-made handlers and drops the rules applied before", async () => {
    applyHttpMocks([{ url: "https://mocked.test/v1/old", json: { from: "rule" } }]);

    applyHttpHandlers([http.get("https://mocked.test/v1/new", () => HttpResponse.json({ ok: 1 }))]);

    const served = await fetch("https://mocked.test/v1/new");
    const dropped = await fetch("https://mocked.test/v1/old").catch(() => undefined);
    expect(await served.json()).toEqual({ ok: 1 });
    expect(dropped?.status).not.toBe(200);
  });
});
