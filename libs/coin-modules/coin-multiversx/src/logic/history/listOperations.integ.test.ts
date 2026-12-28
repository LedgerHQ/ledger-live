import { API_ENDPOINT, DELEGATION_API_ENDPOINT } from "../../test/integEndpoints";
/**
 * Integration tests — hit real MultiversX API.
 */
import type { Operation } from "@ledgerhq/coin-module-framework/api/index";
import { createNetworkApi } from "../../network/api";
import { getBlock } from "./getBlock";
import { listOperations } from "./listOperations";

const ACTIVE_ADDR = "erd1spyavw0956vq68xj8y4tenjpq2wd5a9p2c6j8gsz7ztyrnpxrruqzu66jx";
const ESDT_SENDER = "erd157rdx2l2xwjwyuax9cfr7p0hv5p6fgl6eq5vze9qdcymt7w2e7sqcm7mw6";
const ESDT_RECEIVER = "erd1smy0wx5es4dfx0uh7mffsvz6zrqaeyfzung4458e90nph0t8j0nshsgr25";
const ESDT_TX = "81e5b4b30b616c1148a18748c42b5dc9af4905c6b0e6af16ffbfd56f31973f48";
const WITHDRAW_TX = "b16a8ee5927720fb84e55f68df7406c9fea2f428170a8174bb66ee788d8a5cdf";
const WITHDRAW_PROVIDER = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhllllsajxzat";
const RELAYED_SENDER = "erd10srtnyng6aad7ltl6m69s0esc7pkvgvjd4pzggqxkzu306ntvxksa962yx";
const RELAYER = "erd196hwah77ctzl4g7n6077286snx0rquhzm866cxrkx5psp0qdq5hsq6hvgv";
const RELAYED_TX = "0f37acbc037630def1914c248f30a6dc59bc967c4371528dfa526903d00d0966";
const RELAYED_ROUND = 33315043;

function getTypesAndAssets(items: Operation[], hash: string): string[][] {
  return items.filter(op => op.tx.hash === hash).map(op => [op.type, op.asset.type]);
}

describe("listOperations (integration)", () => {
  const api = createNetworkApi(API_ENDPOINT, DELEGATION_API_ENDPOINT);

  it("returns a page with items array", async () => {
    const result = await listOperations(api, ACTIVE_ADDR, { minHeight: 0 });
    expect(Array.isArray(result.items)).toBe(true);
  });

  it("returns operations with required fields", async () => {
    const result = await listOperations(api, ACTIVE_ADDR, { minHeight: 0 });
    if (result.items.length > 0) {
      const op = result.items[0];
      expect(typeof op.id).toBe("string");
      expect(typeof op.type).toBe("string");
      expect(typeof op.value).toBe("bigint");
      expect(op.tx.hash.length).toBeGreaterThan(0);
    }
  });

  it("gives the receiver of a token only the token row, and the sender its native row too", async () => {
    const received = await listOperations(api, ESDT_RECEIVER, { minHeight: 0 });
    const sent = await listOperations(api, ESDT_SENDER, { minHeight: 0 });

    expect(getTypesAndAssets(received.items, ESDT_TX)).toEqual([["IN", "esdt"]]);
    expect(getTypesAndAssets(sent.items, ESDT_TX).sort()).toEqual([
      ["OUT", "esdt"],
      ["OUT", "native"],
    ]);
  });

  it("reads the withdrawn amount of a withdraw whose first transfer is empty", async () => {
    const page = await listOperations(api, ESDT_SENDER, { minHeight: 0 });
    const withdraw = page.items.find(op => op.tx.hash === WITHDRAW_TX);

    expect(withdraw?.type).toBe("WITHDRAW_UNBONDED");
    expect(withdraw?.details?.amount).toBe("1000000000000000000");
    expect(withdraw?.details?.familyExtra).toEqual({
      amount: "1000000000000000000",
      contract: WITHDRAW_PROVIDER,
    });
  });

  it("names the relayer as the fees payer of a relayed transaction, as getBlock does", async () => {
    const page = await listOperations(api, RELAYED_SENDER, { minHeight: 0 });
    const block = await getBlock(api, RELAYED_ROUND);

    const op = page.items.find(item => item.tx.hash === RELAYED_TX);
    const blockTx = block.transactions.find(tx => tx.hash === RELAYED_TX);
    expect(op?.tx.feesPayer).toBe(RELAYER);
    expect(blockTx?.feesPayer).toBe(RELAYER);
  });
});
