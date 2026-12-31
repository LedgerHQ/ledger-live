import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import type { PolkadotCoinConfig } from "../config";
import { polkadotMainnetConfigValue } from "../test/config.fixture";
import { getBalance } from "./getBalance";

describe("getBalance", () => {
  const mockServer = setupServer();
  const config: PolkadotCoinConfig = {
    ...polkadotMainnetConfigValue,
    sidecar: { url: "http://polkadot.explorer.com" },
  };
  it("gets the balance of a Polkadot account", async () => {
    mockServer.listen({ onUnhandledRequest: "error" });
    mockServer.use(
      http.get(
        "http://polkadot.explorer.com/accounts/1a1LcBX6hGPKg5aQ6DXZpAHCCzWjckhea4sz3P1PvL3oc4F/balance-info",
        () => HttpResponse.json({ locks: [], free: 100, transferable: 100, at: { height: 10 } }),
      ),
    );

    expect(await getBalance(config, "1a1LcBX6hGPKg5aQ6DXZpAHCCzWjckhea4sz3P1PvL3oc4F")).toEqual([
      { value: BigInt(100), asset: { type: "native" } },
    ]);
  });

  it.each([
    { label: "partly bonded", transferable: 40, reserved: 0, value: 100n, locked: 60n },
    { label: "fully bonded", transferable: 0, reserved: 0, value: 100n, locked: 100n },
    { label: "reserving", transferable: 100, reserved: 60, value: 160n, locked: 60n },
  ])(
    "reports the non-transferable part as locked for a $label account",
    async ({ transferable, reserved, value, locked }) => {
      mockServer.listen({ onUnhandledRequest: "error" });
      mockServer.use(
        http.get(
          "http://polkadot.explorer.com/accounts/1a1LcBX6hGPKg5aQ6DXZpAHCCzWjckhea4sz3P1PvL3oc4F/balance-info",
          () =>
            HttpResponse.json({
              locks: [],
              free: 100,
              transferable,
              reserved,
              at: { height: 10 },
            }),
        ),
      );

      expect(await getBalance(config, "1a1LcBX6hGPKg5aQ6DXZpAHCCzWjckhea4sz3P1PvL3oc4F")).toEqual([
        { value, locked, asset: { type: "native" } },
      ]);
    },
  );
});
