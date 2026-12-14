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
const anyProbeUrl = "https://*/api/v2/config/backend-version";

const server = setupServer();
let requests: { method: string; url: string }[] = [];

function configureExplorer(explorer: Record<string, unknown> | undefined) {
  LiveConfig.setConfig({
    config_currency_adi: { type: "object", default: { explorer } },
  } as never);
}

function answer(resolver: () => Response | Promise<Response>, options: { once?: boolean } = {}) {
  server.use(
    http.all(
      anyProbeUrl,
      ({ request }) => {
        requests.push({ method: request.method, url: request.url });
        return resolver();
      },
      options,
    ),
  );
}

const status = (code: number) => () => new HttpResponse(null, { status: code });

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
    configureExplorer(evmDefaults.adi.explorer);
    requests = [];
  });

  afterEach(() => {
    jest.useRealTimers();
    server.resetHandlers();
  });

  describe("status handling", () => {
    it("reports geoRestricted on a 403", async () => {
      answer(status(403));

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({
        ready: false,
        reason: "geoRestricted",
      });
      expect(requests).toEqual([{ method: "GET", url: defaultProbeUrl }]);
    });

    it.each([200, 204, 299])("is ready on a %s", async code => {
      answer(status(code));

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(requests).toHaveLength(1);
    });

    it.each([401, 404, 429, 500, 503])("throws on a %s and sends no second request", async code => {
      answer(status(code));

      await expect(probeExplorerReadiness(adi)).rejects.toThrow(String(code));
      expect(requests).toHaveLength(1);
    });

    it("throws on a network error and sends no second request", async () => {
      answer(() => HttpResponse.error());

      await expect(probeExplorerReadiness(adi)).rejects.toThrow(TypeError);
      expect(requests).toHaveLength(1);
    });
  });

  describe("timeout", () => {
    beforeEach(() => {
      jest.useFakeTimers({ doNotFake: ["queueMicrotask", "nextTick", "setImmediate"] });
    });

    it("throws after the timeout when the explorer never answers", async () => {
      answer(async () => {
        await delay("infinite");
        return status(200)();
      });

      let settled = false;
      const outcome = probeExplorerReadiness(adi).catch((error: unknown) => {
        settled = true;
        return error;
      });
      await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS - 1);
      expect(settled).toBe(false);
      await jest.advanceTimersByTimeAsync(1);

      expect(await outcome).toEqual(
        expect.objectContaining({ message: expect.stringMatching(/timed out/) }),
      );
      expect(requests).toHaveLength(1);
    });

    it("sends a new request after a timeout", async () => {
      answer(status(200));
      answer(
        async () => {
          await delay("infinite");
          return status(200)();
        },
        { once: true },
      );

      const first = probeExplorerReadiness(adi).catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS);
      expect(await first).toEqual(
        expect.objectContaining({ message: expect.stringMatching(/timed out/) }),
      );

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(requests).toHaveLength(2);
    });
  });

  describe("concurrent calls", () => {
    it("shares one request and its result", async () => {
      const { opened, release } = gate();
      answer(async () => {
        await opened;
        return status(403)();
      });

      const calls = [
        probeExplorerReadiness(adi),
        probeExplorerReadiness(adi),
        probeExplorerReadiness(adi),
      ];
      release();

      await expect(Promise.all(calls)).resolves.toEqual(
        Array.from({ length: 3 }, () => ({ ready: false, reason: "geoRestricted" })),
      );
      expect(requests).toHaveLength(1);
    });

    it("sends a new request once the previous one settled", async () => {
      answer(status(200));
      answer(status(403), { once: true });

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({
        ready: false,
        reason: "geoRestricted",
      });
      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(requests).toHaveLength(2);
    });

    it("does not reuse a failed request", async () => {
      answer(status(200));
      answer(() => HttpResponse.error(), { once: true });

      await expect(probeExplorerReadiness(adi)).rejects.toThrow(TypeError);
      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(requests).toHaveLength(2);
    });

    it("gives every concurrent caller the same failure", async () => {
      const { opened, release } = gate();
      answer(async () => {
        await opened;
        return status(503)();
      });

      const calls = [probeExplorerReadiness(adi), probeExplorerReadiness(adi)];
      release();

      await expect(calls[0]).rejects.toThrow("503");
      await expect(calls[1]).rejects.toThrow("503");
      expect(requests).toHaveLength(1);
    });
  });

  describe("probe url", () => {
    it("is built from the default explorer configuration", () => {
      expect(getExplorerProbeUrl("adi")).toBe(defaultProbeUrl);
    });

    it("follows a changed configuration at call time", async () => {
      answer(status(200));

      configureExplorer({ type: "blockscout", uri: "https://other-explorer.test/api" });
      await probeExplorerReadiness(adi);

      expect(requests).toEqual([
        { method: "GET", url: "https://other-explorer.test/api/v2/config/backend-version" },
      ]);
    });

    it.each(["https://explorer.test/api", "https://explorer.test/api/", "https://explorer.test"])(
      "handles the configured uri %s",
      uri => {
        configureExplorer({ type: "blockscout", uri });

        expect(getExplorerProbeUrl("adi")).toBe(
          "https://explorer.test/api/v2/config/backend-version",
        );
      },
    );

    it.each([
      ["a non-https uri", { type: "blockscout", uri: "http://explorer.test/api" }],
      ["a missing uri", { type: "none" }],
      ["no explorer", undefined],
    ])("throws for %s and sends no request", async (_name, explorer) => {
      configureExplorer(explorer);

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("no https explorer uri");
      expect(requests).toHaveLength(0);
    });
  });
});
