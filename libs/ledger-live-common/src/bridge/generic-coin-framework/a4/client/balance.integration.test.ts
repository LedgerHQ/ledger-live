import "../../../../__tests__/test-helpers/setup.integration";
import { fetchA4Balances } from "./balance";
import { deriveA4AccountId } from "./accountId";
import { A4Client } from "./index";
import { resolveA4BaseUrl } from "./utils";

describe("A4 balance against the production server", () => {
  const address = "0x00000000219ab540356cBB839Cbe05303d7705Fa";
  const client = new A4Client(resolveA4BaseUrl("prd"), "ethereum");

  it("reads the native balance first, then erc20 tokens owned by the address", async () => {
    const balances = await fetchA4Balances(client, deriveA4AccountId(address), {
      address,
      chain: "ethereum",
      maxDcRoamRetries: 0,
      supportedTokens: ["erc20"],
    });

    const [native, ...tokens] = balances;
    expect(native).toEqual({ asset: { type: "native" }, value: expect.any(BigInt) });
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens).toEqual(
      tokens.map(() => ({
        asset: {
          type: "erc20",
          assetReference: expect.stringMatching(/^0x[0-9a-f]{40}$/),
          assetOwner: address,
        },
        value: expect.any(BigInt),
      })),
    );
  });
});
