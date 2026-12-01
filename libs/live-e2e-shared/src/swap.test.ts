import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";

type QuoteItem = Record<string, unknown>;

let server: Server;
let quoteAbove: (amountFrom: number) => QuoteItem[];
let getMinimumSwapAmount: typeof import("./swap.js").getMinimumSwapAmount;
let Account: typeof import("./enum/Account.js").Account;

const OFF_LIMITS_BELOW_75 = [
  { provider: "exodus", code: "amount_off_limits", parameter: { minAmount: "74" } },
];

before(async () => {
  server = createServer((req, res) => {
    const amountFrom = Number(
      new URL(req.url ?? "", "http://localhost").searchParams.get("amountFrom"),
    );
    const body = amountFrom < 75 ? OFF_LIMITS_BELOW_75 : quoteAbove(amountFrom);
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(body));
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  process.env.SWAP_API_BASE = `http://127.0.0.1:${port}/swap/v5`;
  ({ getMinimumSwapAmount } = await import("./swap.js"));
  ({ Account } = await import("./enum/Account.js"));
});

after(() => {
  server.close();
});

const pair = () => ({ accountFrom: Account.HEDERA_1, accountTo: Account.XRP_1 });

test("returns the provider minimum with margin when a provider quotes it", async () => {
  quoteAbove = amountFrom => [{ provider: "exodus", amountTo: amountFrom / 20 }];

  assert.equal(await getMinimumSwapAmount(pair()), 88.8);
});

test("raises the amount to the minimum another provider reports", async () => {
  quoteAbove = amountFrom =>
    amountFrom < 500
      ? [{ provider: "changelly_v2", code: "amount_off_limits", parameter: { minAmount: "498.8" } }]
      : [{ provider: "changelly_v2", amountTo: amountFrom / 20 }];

  assert.equal(await getMinimumSwapAmount(pair()), 598.56);
});

test("throws with the provider errors when no provider ever quotes", async () => {
  quoteAbove = () => [{ provider: "exodus", code: "failed_to_get_quote_error" }];

  await assert.rejects(
    getMinimumSwapAmount(pair()),
    /No provider quoted hedera->ripple after 3 attempts.*exodus: failed_to_get_quote_error/,
  );
});
