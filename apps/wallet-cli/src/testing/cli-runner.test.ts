// Wraps globalThis.fetch on first load, so it must run before a test captures the original fetch.
import "../live-common-setup";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "bun:test";
import http from "node:http";
import https from "node:https";
import {
  liveCommonAxiosDefaults,
  ORIGINAL_HOST_HEADER,
  redirectHttpTo,
  runCleanups,
  runCli,
} from "./cli-runner";
import { MockServer } from "./mock-server";
import { makeSessionDir } from "./session-fixture";
import { pointStateHomeAt } from "./state-home";

type Reply = { status: number; body: string };

function send(start: (onResponse: (res: http.IncomingMessage) => void) => http.ClientRequest) {
  return new Promise<Reply>((resolve, reject) => {
    const req = start(res => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", chunk => {
        body += chunk;
      });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

// Only the axios copy that live-common resolves is switched to fetch; the other copies in the
// tree (tronweb, ledger-cal-service) use axios' Node adapter, which goes through http(s).request.
describe("redirectHttpTo", () => {
  // `.invalid` never resolves, so a broken redirect fails fast instead of reaching the network.
  const EXTERNAL_HOST = "api.wallet-cli.invalid";

  const receivedHosts: (string | null)[] = [];
  const server = new MockServer([
    {
      method: "GET",
      match: "/url",
      response: { via: "url" },
      onRequest: req => void receivedHosts.push(req.headers.get(ORIGINAL_HOST_HEADER)),
    },
    {
      method: "POST",
      match: "/options",
      response: { via: "options" },
      onRequest: req => void receivedHosts.push(req.headers.get(ORIGINAL_HOST_HEADER)),
    },
    {
      method: "PUT",
      match: "/both",
      response: { via: "url-and-options" },
      onRequest: req =>
        Response.json({
          via: "url-and-options",
          host: req.headers.get(ORIGINAL_HOST_HEADER),
          custom: req.headers.get("x-custom"),
        }),
    },
    {
      method: "POST",
      match: "/fetch",
      response: null,
      onRequest: async req =>
        Response.json({
          host: req.headers.get(ORIGINAL_HOST_HEADER),
          custom: req.headers.get("x-custom"),
          body: await req.text(),
        }),
    },
    { method: "GET", match: "/local", response: { via: "local" } },
  ]);

  beforeAll(() => server.start());
  afterAll(() => server.stop());
  afterEach(() => {
    receivedHosts.length = 0;
    server.takeUnmatched();
    return redirectHttpTo(null);
  });

  it("redirects an external http.request given a URL and preserves the original host", async () => {
    await redirectHttpTo(server.port);

    const reply = await send(cb => http.request(`http://${EXTERNAL_HOST}/url`, cb));

    expect(reply).toEqual({ status: 200, body: JSON.stringify({ via: "url" }) });
    expect(receivedHosts).toEqual([EXTERNAL_HOST]);
  });

  it("redirects an external https.request given options and preserves the original host", async () => {
    await redirectHttpTo(server.port);

    const reply = await send(cb =>
      https.request({ hostname: EXTERNAL_HOST, path: "/options", method: "POST" }, cb),
    );

    expect(reply).toEqual({ status: 200, body: JSON.stringify({ via: "options" }) });
    expect(receivedHosts).toEqual([EXTERNAL_HOST]);
  });

  it("keeps the method, headers and original host of an external https.request given a URL and options", async () => {
    await redirectHttpTo(server.port);

    const reply = await send(cb =>
      https.request(
        `https://${EXTERNAL_HOST}/both`,
        { method: "PUT", headers: { "x-custom": "ok" } },
        cb,
      ),
    );

    expect(reply).toEqual({
      status: 200,
      body: JSON.stringify({ via: "url-and-options", host: EXTERNAL_HOST, custom: "ok" }),
    });
  });

  it("preserves the original host on redirected fetch calls for string, URL and Request inputs", async () => {
    await redirectHttpTo(server.port);

    const fromString = await fetch(`https://${EXTERNAL_HOST}/fetch`, {
      method: "POST",
      headers: { "x-custom": "from-string" },
      body: "a",
    }).then(r => r.json());
    const fromUrl = await fetch(new URL(`https://${EXTERNAL_HOST}:8443/fetch`), {
      method: "POST",
      headers: { "x-custom": "from-url" },
      body: "b",
    }).then(r => r.json());
    const fromRequest = await fetch(
      new Request(`https://${EXTERNAL_HOST}/fetch`, {
        method: "POST",
        headers: { "x-custom": "from-request" },
        body: "c",
      }),
    ).then(r => r.json());

    expect(fromString).toEqual({ host: EXTERNAL_HOST, custom: "from-string", body: "a" });
    expect(fromUrl).toEqual({ host: `${EXTERNAL_HOST}:8443`, custom: "from-url", body: "b" });
    expect(fromRequest).toEqual({ host: EXTERNAL_HOST, custom: "from-request", body: "c" });
  });

  it("records and drains unmatched MockServer requests", async () => {
    const res = await fetch(`http://localhost:${server.port}/no-such-route`);

    expect(res.status).toBe(404);
    expect(server.unmatched).toEqual(["GET /no-such-route"]);
    expect(server.takeUnmatched()).toEqual(["GET /no-such-route"]);
    expect(server.unmatched).toEqual([]);
  });

  it("leaves requests to localhost untouched", async () => {
    await redirectHttpTo(1);

    const reply = await send(cb => http.request(`http://localhost:${server.port}/local`, cb));

    expect(reply).toEqual({ status: 200, body: JSON.stringify({ via: "local" }) });
  });

  it("puts the original fetch, http(s).request and axios adapter back when cleared", async () => {
    const axiosDefaults = await liveCommonAxiosDefaults();
    const original = {
      fetch: globalThis.fetch,
      http: http.request,
      https: https.request,
      axiosAdapters: axiosDefaults.map(defaults => defaults.adapter),
    };
    expect(axiosDefaults).not.toHaveLength(0);
    // axios defaults to an adapter list, never the bare "fetch": if an earlier test left it
    // switched, the restore check below would pass trivially, so fail here instead.
    expect(original.axiosAdapters).not.toContain("fetch");

    await redirectHttpTo(server.port);
    expect(globalThis.fetch).not.toBe(original.fetch);
    expect(axiosDefaults.map(defaults => defaults.adapter)).toEqual(
      axiosDefaults.map(() => "fetch"),
    );
    await redirectHttpTo(null);

    expect(globalThis.fetch).toBe(original.fetch);
    expect(http.request).toBe(original.http);
    expect(https.request).toBe(original.https);
    expect(axiosDefaults.map(defaults => defaults.adapter)).toEqual(original.axiosAdapters);
  });

  it("installs once when redirects overlap, so clearing still puts the originals back", async () => {
    const original = { fetch: globalThis.fetch, http: http.request, https: https.request };

    await Promise.all([redirectHttpTo(server.port), redirectHttpTo(server.port)]);
    await redirectHttpTo(null);

    expect(globalThis.fetch).toBe(original.fetch);
    expect(http.request).toBe(original.http);
    expect(https.request).toBe(original.https);
  });
});

describe("runCleanups", () => {
  it("runs every cleanup, last first, even when one throws, and returns the first error", () => {
    const ran: string[] = [];
    const first = new Error("first");

    const failure = runCleanups([
      () => ran.push("a"),
      () => {
        ran.push("b");
        throw new Error("second");
      },
      () => {
        ran.push("c");
        throw first;
      },
    ]);

    expect(ran).toEqual(["c", "b", "a"]);
    expect(failure).toEqual({ error: first });
  });
});

describe("runCli", () => {
  it("captures what bunli prints to the process streams, then puts the streams back", async () => {
    const original = {
      stdout: process.stdout.write,
      stderr: process.stderr.write,
      isTTY: Object.getOwnPropertyDescriptor(process.stdout, "isTTY"),
    };

    const version = await runCli(["--version"]);
    const unknown = await runCli(["nope"]);

    expect(JSON.parse(version.stdout).data.type).toBe("version");
    expect(JSON.parse(unknown.stderr).error.kind).toBe("command-not-found");
    expect(process.stdout.write).toBe(original.stdout);
    expect(process.stderr.write).toBe(original.stderr);
    expect(Object.getOwnPropertyDescriptor(process.stdout, "isTTY")).toEqual(original.isTTY);
  });

  it("removes the HTTP redirect when setup fails before the command runs", async () => {
    const originalFetch = globalThis.fetch;

    await expect(
      runCli(["--version"], {
        WALLET_CLI_MOCK_PORT: "1",
        WALLET_CLI_MOCK_DMK: "1",
        WALLET_CLI_MOCK_APP_RESULTS: "not json",
      }),
    ).rejects.toThrow(SyntaxError);

    expect(globalThis.fetch).toBe(originalFetch);
  });

  it("refuses an XDG_STATE_HOME the test set in process.env but didn't pass", async () => {
    const seeded = makeSessionDir([]);
    const restoreStateHome = pointStateHomeAt(seeded.env.XDG_STATE_HOME);
    try {
      await expect(runCli(["session", "view"])).rejects.toThrow("pass it in env too");
      expect((await runCli(["session", "view"], seeded.env)).exitCode).toBe(0);
    } finally {
      restoreStateHome();
      seeded.cleanup();
    }
  });

  it("refuses a LOCALAPPDATA other than the XDG_STATE_HOME it points the state dir at", async () => {
    const seeded = makeSessionDir([]);
    const refusal =
      "runCli points LOCALAPPDATA at XDG_STATE_HOME: pass only XDG_STATE_HOME, or the same dir in both";
    try {
      await expect(
        runCli(["session", "view"], { LOCALAPPDATA: seeded.env.LOCALAPPDATA }),
      ).rejects.toThrow(refusal);
      await expect(
        runCli(["session", "view"], {
          ...seeded.env,
          LOCALAPPDATA: `${seeded.env.XDG_STATE_HOME}-other`,
        }),
      ).rejects.toThrow(refusal);
      expect((await runCli(["session", "view"], seeded.env)).exitCode).toBe(0);
    } finally {
      seeded.cleanup();
    }
  });
});
