import { net } from "electron";
import { evmDefaults } from "@ledgerhq/coin-evm/config";
import { ADI_EXPLORER_HOST, fetchExplorerStatus } from "./explorerStatus";

jest.mock("electron", () => ({
  net: { fetch: jest.fn() },
}));

const allowedUrl = `https://${ADI_EXPLORER_HOST}/api/v2/config/backend-version`;

describe("fetchExplorerStatus", () => {
  it.each([403, 200])("returns the status %s and nothing else", async status => {
    jest.mocked(net.fetch).mockResolvedValue({ status, text: jest.fn() } as never);

    await expect(fetchExplorerStatus(allowedUrl)).resolves.toBe(status);

    expect(net.fetch).toHaveBeenCalledTimes(1);
    expect(net.fetch).toHaveBeenCalledWith(
      allowedUrl,
      expect.objectContaining({
        method: "GET",
        redirect: "manual",
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("returns a redirect status as is", async () => {
    jest.mocked(net.fetch).mockResolvedValue({ status: 302 } as never);

    await expect(fetchExplorerStatus(allowedUrl)).resolves.toBe(302);
  });

  it.each([
    ["a non-string", 42],
    ["an unparsable string", "not a url"],
    ["http", `http://${ADI_EXPLORER_HOST}/api`],
    ["another host", "https://example.com/api"],
    ["a look-alike host", `https://${ADI_EXPLORER_HOST}.evil.test/api`],
    ["a userinfo trick", `https://${ADI_EXPLORER_HOST}@evil.test/api`],
    ["credentials", `https://user:secret@${ADI_EXPLORER_HOST}/api`],
    ["a custom port", `https://${ADI_EXPLORER_HOST}:8443/api`],
  ])("rejects %s without sending a request", async (_name, url) => {
    await expect(fetchExplorerStatus(url)).rejects.toThrow();

    expect(net.fetch).not.toHaveBeenCalled();
  });

  it("rejects when the request fails", async () => {
    jest.mocked(net.fetch).mockRejectedValue(new Error("net::ERR_CONNECTION_REFUSED"));

    await expect(fetchExplorerStatus(allowedUrl)).rejects.toThrow("ERR_CONNECTION_REFUSED");
  });

  it("allows the host of the ADI explorer default configuration", () => {
    expect(new URL(evmDefaults.adi.explorer.uri).host).toBe(ADI_EXPLORER_HOST);
  });
});
