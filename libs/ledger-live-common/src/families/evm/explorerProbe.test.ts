import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { evmDefaults } from "@ledgerhq/coin-evm/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  EXPLORER_PROBE_TIMEOUT_MS,
  getExplorerProbeUrl,
  probeExplorerReadiness,
} from "./explorerProbe";

const adi = getCryptoCurrencyById("adi");
const defaultProbeUrl = "https://explorer-bls.adifoundation.ai/api/v2/config/backend-version";
const rpcUri = "https://rpc.adifoundation.ai";
const restricted = { ready: false, reason: "geoRestricted" };

const server = setupServer();
let requests: { method: string; url: string }[] = [];

function configure(overrides: Record<string, unknown> = {}) {
  LiveConfig.setConfig({
    config_currency_adi: { type: "object", default: { ...evmDefaults.adi, ...overrides } },
  } as never);
}

type Resolver = () => Response | Promise<Response>;

function record(resolver: Resolver) {
  return ({ request }: { request: Request }) => {
    requests.push({ method: request.method, url: request.url });
    return resolver();
  };
}

function explorer(resolver: Resolver, options: { once?: boolean } = {}) {
  server.use(http.all("*/api/v2/config/backend-version", record(resolver), options));
}

function rpc(resolver: Resolver, options: { once?: boolean } = {}) {
  server.use(http.all(rpcUri, record(resolver), options));
}

const status = (code: number) => () => new HttpResponse(null, { status: code });
const chain = (result: unknown) => () => HttpResponse.json({ jsonrpc: "2.0", id: 1, result });
const adiChain = chain(`0x${evmDefaults.adi.chainId.toString(16)}`);
const hang: Resolver = async () => {
  await delay("infinite");
  return status(200)();
};
const methods = () => requests.map(({ method, url }) => `${method} ${url}`);

function gate() {
  let release: () => void = () => {};
  const opened = new Promise<void>(resolve => (release = resolve));
  return { opened, release };
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

afterAll(() => {
  server.close();
});

describe("explorer probe", () => {
  beforeEach(() => {
    configure();
    requests = [];
  });

  afterEach(() => {
    jest.useRealTimers();
    server.resetHandlers();
  });

  describe("readiness", () => {
    it.each([200, 204])("is ready on an explorer %s and does not ask the rpc", async code => {
      explorer(status(code));

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(methods()).toEqual([`GET ${defaultProbeUrl}`]);
    });

    it.each([
      ["a 403", status(403)],
      ["a 404", status(404)],
      ["a 500", status(500)],
      ["a network error", () => HttpResponse.error()],
    ])(
      "is geoRestricted when the explorer fails with %s and the rpc answers",
      async (_, answer) => {
        explorer(answer);
        rpc(adiChain);

        await expect(probeExplorerReadiness(adi)).resolves.toEqual(restricted);
        expect(methods()).toEqual([`GET ${defaultProbeUrl}`, `POST ${rpcUri}/`]);
      },
    );

    it("sends eth_chainId to the rpc", async () => {
      let body: unknown;
      explorer(status(403));
      server.use(
        http.post(rpcUri, async ({ request }) => {
          body = await request.json();
          return adiChain();
        }),
      );

      await probeExplorerReadiness(adi);

      expect(body).toEqual({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] });
    });

    it("counts a redirected explorer answer as a failure", async () => {
      explorer(() => HttpResponse.redirect("https://explorer-bls.adifoundation.ai/blocked", 302));
      server.use(http.get("https://explorer-bls.adifoundation.ai/blocked", status(200)));
      rpc(adiChain);

      await expect(probeExplorerReadiness(adi)).resolves.toEqual(restricted);
    });

    it("does not count a normalised explorer url as a redirect", async () => {
      configure({
        explorer: { type: "blockscout", uri: "https://EXPLORER-BLS.adifoundation.ai:443/api" },
      });
      explorer(status(200));

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(requests.map(({ method }) => method)).toEqual(["GET"]);
    });

    it.each([
      ["a network error", () => HttpResponse.error(), "Failed to fetch"],
      ["a 503", status(503), "503"],
      ["another chain", chain("0x1"), "expected 36900"],
      ["no result", () => HttpResponse.json({ jsonrpc: "2.0", id: 1, error: {} }), "expected"],
    ])("throws when the explorer and the rpc both fail (rpc: %s)", async (_, answer, message) => {
      explorer(status(403));
      rpc(answer);

      await expect(probeExplorerReadiness(adi)).rejects.toThrow(message);
      expect(requests).toHaveLength(2);
    });

    it("throws when no external rpc is configured", async () => {
      configure({ node: { type: "ledger", explorerId: "adi" } });
      explorer(status(403));

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("no external rpc uri");
      expect(requests).toHaveLength(1);
    });
  });

  describe("timeout", () => {
    beforeEach(() => {
      jest.useFakeTimers({ doNotFake: ["queueMicrotask", "nextTick", "setImmediate"] });
    });

    it("asks the rpc once the explorer has not answered after the timeout", async () => {
      explorer(hang);
      rpc(adiChain);

      let settled = false;
      const outcome = probeExplorerReadiness(adi).finally(() => (settled = true));
      await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS - 1);
      expect(settled).toBe(false);
      expect(requests).toHaveLength(1);
      await jest.advanceTimersByTimeAsync(1);

      await expect(outcome).resolves.toEqual(restricted);
      expect(requests).toHaveLength(2);
    });

    it("throws once the rpc has not answered after the timeout", async () => {
      explorer(status(403));
      rpc(hang);

      const outcome = probeExplorerReadiness(adi).catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS);

      expect(await outcome).toEqual(
        expect.objectContaining({ message: expect.stringMatching(/rpc check timed out/) }),
      );
    });
  });

  describe("concurrent calls", () => {
    it("share one explorer request, one rpc request and their result", async () => {
      const { opened, release } = gate();
      explorer(async () => {
        await opened;
        return status(403)();
      });
      rpc(adiChain);

      const calls = [
        probeExplorerReadiness(adi),
        probeExplorerReadiness(adi),
        probeExplorerReadiness(adi),
      ];
      release();

      await expect(Promise.all(calls)).resolves.toEqual(
        Array.from({ length: 3 }, () => restricted),
      );
      expect(requests).toHaveLength(2);
    });

    it("send a new request once the previous one settled", async () => {
      explorer(status(200));
      explorer(status(403), { once: true });
      rpc(adiChain);

      await expect(probeExplorerReadiness(adi)).resolves.toEqual(restricted);
      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(requests).toHaveLength(3);
    });

    it("do not reuse a failed probe", async () => {
      explorer(status(403));
      rpc(adiChain);
      rpc(() => HttpResponse.error(), { once: true });

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("Failed to fetch");
      await expect(probeExplorerReadiness(adi)).resolves.toEqual(restricted);
      expect(requests).toHaveLength(4);
    });

    it("give every concurrent caller the same failure", async () => {
      const { opened, release } = gate();
      explorer(status(403));
      rpc(async () => {
        await opened;
        return status(503)();
      });

      const calls = [probeExplorerReadiness(adi), probeExplorerReadiness(adi)];
      release();

      await expect(calls[0]).rejects.toThrow("503");
      await expect(calls[1]).rejects.toThrow("503");
      expect(requests).toHaveLength(2);
    });
  });

  describe("probe url", () => {
    it("is built from the default explorer configuration", () => {
      expect(getExplorerProbeUrl("adi")).toBe(defaultProbeUrl);
    });

    it("follows a changed configuration at call time", async () => {
      explorer(status(200));

      configure({ explorer: { type: "blockscout", uri: "https://other-explorer.test/api" } });
      await probeExplorerReadiness(adi);

      expect(methods()).toEqual(["GET https://other-explorer.test/api/v2/config/backend-version"]);
    });

    it("reads the rpc uri and the chain id at call time", async () => {
      const otherChainId = evmDefaults.adi.chainId + 1;
      explorer(status(403));
      server.use(
        http.all("https://other-rpc.test", record(chain(`0x${otherChainId.toString(16)}`))),
      );

      configure({
        node: { type: "external", uri: "https://other-rpc.test" },
        chainId: otherChainId,
      });
      await expect(probeExplorerReadiness(adi)).resolves.toEqual(restricted);

      expect(requests.map(({ method }) => method)).toEqual(["GET", "POST"]);
      expect(new URL(requests[1].url).host).toBe("other-rpc.test");
    });

    it.each([
      "https://explorer.test/api",
      "https://explorer.test/api/",
      "https://explorer.test",
      "http://explorer.test/api",
    ])("handles the configured uri %s", uri => {
      configure({ explorer: { type: "blockscout", uri } });

      expect(getExplorerProbeUrl("adi")).toBe(
        `${uri.split("://")[0]}://explorer.test/api/v2/config/backend-version`,
      );
    });

    it.each([
      ["a non-http uri", { type: "blockscout", uri: "ftp://explorer.test/api" }],
      ["a missing uri", { type: "none" }],
      ["no explorer", undefined],
    ])("throws for %s and sends no request", async (_name, explorerConfig) => {
      configure({ explorer: explorerConfig });

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("no http explorer uri");
      expect(requests).toHaveLength(0);
    });
  });
});
