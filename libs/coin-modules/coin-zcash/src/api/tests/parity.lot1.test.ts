/**
 * Parity: each CoinModuleApi method against the legacy bridge path that does
 * the same job today, fed the same inputs. Temporary.
 */
import BitcoinLikeExplorer from "@ledgerhq/wallet-btc/explorer/index";
import type { Operation } from "@ledgerhq/types-live";
import { createApi } from "../index";
import { buildBroadcast } from "../../bridge/broadcast";
import { validateAddress as bridgeValidateAddress } from "../../logic/validateAddress";
import { finalizePczt as legacyCombine } from "../../logic/combine";
import { getZCashClient } from "../../logic/utils/engineClient";
import { encodeSignatures } from "../../logic/utils/signatures";
import { encodeCraftedTransaction } from "../../logic/utils/craftedTransaction";
import fixtures from "./fixtures/mainnet-v5-txs.json";
import { TEST_CONFIG, testContext } from "../../test/coinConfig";
import type { ZcashAccount } from "../../types/bridge";

jest.mock("@ledgerhq/live-network/network");
jest.mock("../../logic/utils/engineClient");
jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

// Not a dependency of coin-zcash: reached through wallet-btc's explorer.
const mockNetwork: jest.Mock = jest.requireMock("@ledgerhq/live-network/network").default;
const mockGetZCashClient = getZCashClient as jest.MockedFunction<typeof getZCashClient>;

const finalizeTransaction = jest.fn();
const broadcastTransaction = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockGetZCashClient.mockResolvedValue({
    finalizeTransaction,
    broadcastTransaction,
  } as unknown as Awaited<ReturnType<typeof getZCashClient>>);
});

const api = createApi("zcash");
const testnetApi = createApi("zcash_testnet");

describe("validateAddress", () => {
  const corpus = [
    "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F",
    "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7G",
    "zs1z7rejlpsa98s2rrrfkwmaxu53e4ue0ulcrw0h4x5g8jl04tak0d3mm47vdtahatqrlkngh9sly",
    "tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU",
    "",
    "not-an-address",
    "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq",
  ];

  it.each(["zcash", "zcash_testnet"])(
    "agrees with the bridge on every address for %s",
    async currencyId => {
      const target = currencyId === "zcash" ? api : testnetApi;
      for (const address of corpus) {
        const legacy = await bridgeValidateAddress(address, { currencyId });
        expect({
          address,
          verdict: await target.validateAddress(testContext, address, {}),
        }).toEqual({
          address,
          verdict: legacy,
        });
      }
    },
  );
});

describe("lastBlock", () => {
  it("returns the height the bridge's sync reads, with the hash and time", async () => {
    mockNetwork.mockResolvedValue({
      data: { height: 3_200_000, hash: "ab".repeat(32), time: "2026-11-30T10:00:00Z" },
    } as never);

    const legacy = await new BitcoinLikeExplorer({
      cryptoCurrency: {
        id: "zcash",
        explorerId: "zcash",
        explorerEndpoint: TEST_CONFIG.explorer.url,
      },
    }).getCurrentBlock();
    const block = await api.lastBlock(testContext);

    expect(block).toEqual({
      height: legacy!.height,
      hash: legacy!.hash,
      time: new Date("2026-11-30T10:00:00Z"),
    });
    expect(mockNetwork.mock.calls[1][0]).toEqual(mockNetwork.mock.calls[0][0]);
  });
});

describe("combine", () => {
  const pczt = "50435a54" + "00".repeat(40);
  const orchardSignatures = ["aa".repeat(64), "bb".repeat(64)];
  const transparentSignatures = ["30" + "cc".repeat(70)];

  beforeEach(() => finalizeTransaction.mockResolvedValue({ txid: "dd".repeat(32), txHex: "05ee" }));

  it.each([
    ["without Ironwood", []],
    ["with Ironwood", ["ff".repeat(64)]],
  ])("finalizes exactly as the bridge does, %s", async (_label, ironwoodSignatures) => {
    const legacy = await legacyCombine(testContext, "zcash", {
      pczt,
      orchardSignatures,
      transparentSignatures,
      ...(ironwoodSignatures.length > 0 ? { ironwoodSignatures } : {}),
    });
    const signed = await api.combine(
      testContext,
      encodeCraftedTransaction({ pczt, pcztTransaction: {} as never }),
      encodeSignatures({ orchardSignatures, transparentSignatures, ironwoodSignatures }),
    );

    expect(signed).toBe(legacy.txHex);
    expect(finalizeTransaction.mock.calls[1]).toEqual(finalizeTransaction.mock.calls[0]);
  });

  it("refuses an untagged signature", async () => {
    await expect(
      api.combine(testContext, encodeCraftedTransaction({ pczt, pcztTransaction: {} as never }), [
        "aa".repeat(64),
      ]),
    ).rejects.toThrow("malformed Zcash signature entry");
  });
});

describe("broadcast", () => {
  const account = { id: "js:2:zcash:xpub:", currency: { id: "zcash" } } as unknown as ZcashAccount;
  // A coinbase spends no transparent outpoint: nothing for the guard to check.
  const txHex = fixtures[1].hex;
  const txid = "cc".repeat(32);

  beforeEach(() => broadcastTransaction.mockResolvedValue(txid));

  it("submits the same bytes to the same endpoint as the bridge for a shielded send", async () => {
    const operation = { hash: "", extra: {} } as unknown as Operation;
    const legacy = await buildBroadcast(testContext)({
      account,
      signedOperation: { signature: txHex, operation },
    } as never);

    expect(await api.broadcast(testContext, txHex)).toBe(legacy.hash);
    expect(broadcastTransaction.mock.calls[1]).toEqual(broadcastTransaction.mock.calls[0]);
  });
});
