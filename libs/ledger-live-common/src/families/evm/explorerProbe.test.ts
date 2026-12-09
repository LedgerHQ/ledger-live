import { evmDefaults } from "@ledgerhq/coin-evm/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  EXPLORER_PROBE_TIMEOUT_MS,
  getExplorerProbeUrl,
  probeExplorerReadiness,
  setExplorerStatusTransport,
} from "./explorerProbe";

const adi = getCryptoCurrencyById("adi");
const defaultProbeUrl = "https://explorer-bls.adifoundation.ai/api/v2/config/backend-version";

function configureExplorer(explorer: Record<string, unknown> | undefined) {
  LiveConfig.setConfig({
    config_currency_adi: { type: "object", default: { explorer } },
  } as never);
}

describe("explorer probe", () => {
  let transport: jest.Mock<Promise<number>, [string]>;

  beforeEach(() => {
    configureExplorer(evmDefaults.adi.explorer);
    transport = jest.fn();
    setExplorerStatusTransport(transport);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("status handling", () => {
    it("reports geoRestricted on a 403", async () => {
      transport.mockResolvedValue(403);

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({
        ready: false,
        reason: "geoRestricted",
      });
      expect(transport).toHaveBeenCalledTimes(1);
    });

    it.each([200, 204, 299])("is ready on a %s", async status => {
      transport.mockResolvedValue(status);

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(transport).toHaveBeenCalledTimes(1);
    });

    it.each([301, 401, 404, 429, 500, 503])(
      "throws on a %s and sends no second request",
      async status => {
        transport.mockResolvedValue(status);

        await expect(probeExplorerReadiness(adi)).rejects.toThrow(String(status));
        expect(transport).toHaveBeenCalledTimes(1);
      },
    );

    it("throws on a network error and sends no second request", async () => {
      transport.mockRejectedValue(new TypeError("Network request failed"));

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("Network request failed");
      expect(transport).toHaveBeenCalledTimes(1);
    });

    it("throws when the transport throws synchronously", async () => {
      transport.mockImplementation(() => {
        throw new Error("no bridge");
      });

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("no bridge");
    });
  });

  describe("timeout", () => {
    it("throws after the timeout when the transport never answers", async () => {
      jest.useFakeTimers();
      transport.mockReturnValue(new Promise(() => {}));

      let settled = false;
      const outcome = probeExplorerReadiness(adi).catch((error: unknown) => {
        settled = true;
        return error;
      });
      await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS - 1);
      expect(settled).toBe(false);
      expect(transport).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(1);

      expect(await outcome).toEqual(
        expect.objectContaining({ message: expect.stringMatching(/timed out/) }),
      );
      expect(transport).toHaveBeenCalledTimes(1);
    });

    it("sends a new request after a timeout", async () => {
      jest.useFakeTimers();
      transport.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(200);

      const first = probeExplorerReadiness(adi).catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS);
      expect(await first).toEqual(
        expect.objectContaining({ message: expect.stringMatching(/timed out/) }),
      );

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(transport).toHaveBeenCalledTimes(2);
    });
  });

  describe("concurrent calls", () => {
    it("shares one request and its result", async () => {
      let answer: (status: number) => void = () => {};
      transport.mockReturnValue(new Promise(resolve => (answer = resolve)));

      const calls = [
        probeExplorerReadiness(adi),
        probeExplorerReadiness(adi),
        probeExplorerReadiness(adi),
      ];
      answer(403);

      await expect(Promise.all(calls)).resolves.toEqual(
        Array(3).fill({ ready: false, reason: "geoRestricted" }),
      );
      expect(transport).toHaveBeenCalledTimes(1);
    });

    it("sends a new request once the previous one settled", async () => {
      transport.mockResolvedValueOnce(403).mockResolvedValueOnce(200);

      await expect(probeExplorerReadiness(adi)).resolves.toEqual({
        ready: false,
        reason: "geoRestricted",
      });
      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(transport).toHaveBeenCalledTimes(2);
    });

    it("does not reuse a failed request", async () => {
      transport.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(200);

      await expect(probeExplorerReadiness(adi)).rejects.toThrow("boom");
      await expect(probeExplorerReadiness(adi)).resolves.toEqual({ ready: true });
      expect(transport).toHaveBeenCalledTimes(2);
    });

    it("gives every concurrent caller the same failure", async () => {
      let fail: (error: Error) => void = () => {};
      transport.mockReturnValue(new Promise((_, reject) => (fail = reject)));

      const calls = [probeExplorerReadiness(adi), probeExplorerReadiness(adi)];
      fail(new Error("down"));

      await expect(calls[0]).rejects.toThrow("down");
      await expect(calls[1]).rejects.toThrow("down");
      expect(transport).toHaveBeenCalledTimes(1);
    });
  });

  describe("probe url", () => {
    it("is built from the default explorer configuration", async () => {
      transport.mockResolvedValue(200);

      await probeExplorerReadiness(adi);

      expect(getExplorerProbeUrl("adi")).toBe(defaultProbeUrl);
      expect(transport).toHaveBeenCalledWith(defaultProbeUrl);
    });

    it("follows a changed configuration at call time", async () => {
      transport.mockResolvedValue(200);

      configureExplorer({ type: "blockscout", uri: "https://other-explorer.test/api" });
      await probeExplorerReadiness(adi);

      expect(transport).toHaveBeenCalledWith(
        "https://other-explorer.test/api/v2/config/backend-version",
      );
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
      expect(transport).not.toHaveBeenCalled();
    });
  });
});
