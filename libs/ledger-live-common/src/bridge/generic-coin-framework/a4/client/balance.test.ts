import { A4HttpError } from "./errors";
import { fetchA4Balances } from "./balance";
import { A4Client } from "./index";
import type { A4BalanceView } from "./types";

jest.mock("./registration", () => ({
  ensureA4Registered: jest.fn().mockResolvedValue(undefined),
  clearA4RegistrationCache: jest.fn(),
}));

const EVM_ADDRESS = "0xBE999727A7DEA74ceeAd95cd52801f974b844C54";
const TRON_ADDRESS = "TMbLHWWJyGCc7QWUpD4uGppmFn9JB4ZKtJ";

function clientReturning(view: A4BalanceView, chain: string): A4Client {
  const client = new A4Client("https://a4.test", chain);
  jest.spyOn(client, "getBalance").mockResolvedValue({ data: view, version: undefined });
  return client;
}

const SUPPORTED_TOKENS = ["erc20", "bep20", "trc10", "trc20"];

function read(
  client: A4Client,
  address: string,
  chain: string,
  supportedTokens: readonly string[] = SUPPORTED_TOKENS,
) {
  return fetchA4Balances(client, "a4-account-id", {
    address,
    chain,
    maxDcRoamRetries: 0,
    supportedTokens,
  });
}

describe("fetchA4Balances", () => {
  it("maps the native amount alone to a single native balance", async () => {
    const client = clientReturning({ assets: { native: "5663865839016241" } }, "ethereum");

    const balances = await read(client, EVM_ADDRESS, "ethereum");

    expect(balances).toEqual([{ asset: { type: "native" }, value: 5663865839016241n }]);
  });

  it("maps bep20 tokens keeping their standard, zero amounts included", async () => {
    const client = clientReturning(
      {
        assets: {
          native: "24224295529913104",
          "bep20.0x55d398326f99059ff775485246999027b3197955": "21824977321141301529",
          "bep20.0xdbb036ad1390839392185924690718e94c05f1e0": "0",
        },
      },
      "bsc",
    );

    const balances = await read(client, EVM_ADDRESS, "bsc");

    expect(balances).toEqual([
      { asset: { type: "native" }, value: 24224295529913104n },
      {
        asset: {
          type: "bep20",
          assetReference: "0x55d398326f99059ff775485246999027b3197955",
          assetOwner: EVM_ADDRESS,
        },
        value: 21824977321141301529n,
      },
      {
        asset: {
          type: "bep20",
          assetReference: "0xdbb036ad1390839392185924690718e94c05f1e0",
          assetOwner: EVM_ADDRESS,
        },
        value: 0n,
      },
    ]);
  });

  it("leaves out the assets of a standard that is not listed", async () => {
    const client = clientReturning(
      {
        assets: {
          native: "1",
          "erc721.0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d": "1",
          "erc1155.0x495f947276749ce646f68ac8c248420045cb7b5e": "3",
        },
      },
      "ethereum",
    );

    const balances = await read(client, EVM_ADDRESS, "ethereum");

    expect(balances).toEqual([{ asset: { type: "native" }, value: 1n }]);
  });

  it("keeps only the native balance when the chain lists no token standard", async () => {
    const client = clientReturning(
      {
        assets: {
          native: "1",
          "erc20.0x55d398326f99059ff775485246999027b3197955": "5",
        },
      },
      "ethereum",
    );

    const balances = await read(client, EVM_ADDRESS, "ethereum", []);

    expect(balances).toEqual([{ asset: { type: "native" }, value: 1n }]);
  });

  it("maps tron native locked amount and trc10 and trc20 tokens", async () => {
    const client = clientReturning(
      {
        assets: {
          native: "50003245",
          "token.trc10.1005074": "222222",
          "token.trc20.TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t": "64480",
        },
        locked: [{ asset: "native", amount: "1000000" }],
      },
      "tron",
    );

    const balances = await read(client, TRON_ADDRESS, "tron");

    expect(balances).toEqual([
      { asset: { type: "native" }, value: 50003245n, locked: 1000000n },
      {
        asset: { type: "trc10", assetReference: "1005074", assetOwner: TRON_ADDRESS },
        value: 222222n,
      },
      {
        asset: {
          type: "trc20",
          assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
          assetOwner: TRON_ADDRESS,
        },
        value: 64480n,
      },
    ]);
  });

  it("rejects a balance that carries stake entries", async () => {
    const client = clientReturning(
      {
        assets: { native: "558420643278436761986" },
        stake: [{ uid: "stake-1", amount: "43018856541314288154" }],
      },
      "monad",
    );

    await expect(read(client, EVM_ADDRESS, "monad")).rejects.toThrow(
      "A4 balance with stake not supported",
    );
  });

  it("rejects a locked entry tied to a stake", async () => {
    const client = clientReturning(
      {
        assets: { native: "91530348" },
        locked: [{ asset: "native", amount: "40308198", stakeUid: "stake-tz1" }],
      },
      "tezos",
    );

    await expect(read(client, "tz1gDgq3i7uKnYdd61ZPhCTtYRdWQ6xQu91N", "tezos")).rejects.toThrow(
      "A4 locked entry not supported: native",
    );
  });

  it("rejects an asset path of a standard it does not know", async () => {
    const client = clientReturning(
      {
        assets: {
          native: "12618069",
          "iou.5553444300000000000000000000000000000000.rGm7WCVp9gb4jZHWTEtGUr4dd74z2XuWhE": "0",
        },
      },
      "ripple",
    );

    await expect(
      read(client, "rNeQgXGJkH7rHCmTovzLtJfXy6Lr8VAFHh", "ripple", ["iou"]),
    ).rejects.toThrow("A4 asset not supported");
  });

  it.each([
    ["an evm asset", "erc20.0x55d398326f99059ff775485246999027b3197955.unexpected"],
    ["a tron asset", "token.trc20.TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t.unexpected"],
    ["an asset without reference", "erc20."],
  ])("rejects %s whose path has the wrong number of segments", async (_name, assetPath) => {
    const client = clientReturning({ assets: { native: "1", [assetPath]: "5" } }, "ethereum");

    await expect(read(client, EVM_ADDRESS, "ethereum")).rejects.toThrow(
      `A4 asset not supported: ${assetPath}`,
    );
  });

  it("rejects a numeric amount whose precision a json number already lost", async () => {
    const client = clientReturning(
      JSON.parse('{"assets":{"native":9007199254740993}}'),
      "ethereum",
    );

    await expect(read(client, EVM_ADDRESS, "ethereum")).rejects.toThrow(
      "A4 balance value not readable for native",
    );
  });

  it("rejects an invalid amount instead of reading it as zero", async () => {
    const client = clientReturning(
      { assets: { native: "1", "bep20.0x55d398326f99059ff775485246999027b3197955": "invalid" } },
      "bsc",
    );

    await expect(read(client, EVM_ADDRESS, "bsc")).rejects.toThrow("A4 balance value not readable");
  });

  it("rejects a balance without native entry", async () => {
    const client = clientReturning({ assets: {} }, "ethereum");

    await expect(read(client, EVM_ADDRESS, "ethereum")).rejects.toThrow(
      "A4 balance has no native entry",
    );
  });

  it("rethrows an A4 http error", async () => {
    const client = new A4Client("https://a4.test", "ethereum");
    jest.spyOn(client, "getBalance").mockRejectedValue(new A4HttpError("still syncing", 422));

    await expect(read(client, EVM_ADDRESS, "ethereum")).rejects.toMatchObject({ status: 422 });
  });
});
