import { LedgerAPI5xx, getNetworkState, setNetworkState } from "@ledgerhq/live-network";
import type { ChainwatchAccount, ChainwatchNetwork } from "@ledgerhq/types-live";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import ChainwatchAccountManager from "./ChainwatchAccountManager";

const chainwatchNetwork: ChainwatchNetwork = {
  ledgerLiveId: "avalanche_c_chain",
  chainwatchId: "avax",
  nbConfirmations: 1,
};
const accountUrl = "https://chainwatch/avax/account/user-id/";
const addressesUrl = `${accountUrl}addresses/`;
const monitorUrl = `${accountUrl}monitor/`;
const server = setupServer();
const initialCallsRetry = getNetworkState().getCallsRetry;
let accountManager: ChainwatchAccountManager;

/** Answers each call with the next status of `statuses`, then 200, and returns the bodies sent. */
const answer = (
  method: "get" | "put" | "delete",
  url: string,
  { statuses = [], json }: { statuses?: number[]; json?: ChainwatchAccount } = {},
) => {
  const bodies: unknown[] = [];
  server.use(
    http[method](url, async ({ request }) => {
      const body = await request.text();
      bodies.push(body ? JSON.parse(body) : undefined);
      const status = statuses[bodies.length - 1] ?? 200;
      return status === 200 && json ? HttpResponse.json(json) : new HttpResponse(null, { status });
    }),
  );
  return bodies;
};

const bc1Addresses = (length: number) =>
  Array.from({ length }, (_, index) => `bc1q${String(index).padStart(4, "0")}`);

describe("ChainwatchAccountManager", () => {
  beforeAll(() => {
    // live-network retries failed GETs: turn it off so 404 and 500 answers fail at once.
    setNetworkState({ getCallsRetry: 0 });
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => {
    server.close();
    setNetworkState({ getCallsRetry: initialCallsRetry });
  });

  beforeEach(() => {
    accountManager = new ChainwatchAccountManager(
      "https://chainwatch",
      "user-id",
      chainwatchNetwork,
    );
  });

  it("should treat a missing Chainwatch account as absent", async () => {
    answer("get", accountUrl, { statuses: [404] });

    await expect(accountManager.getChainwatchAccount()).resolves.toBeUndefined();
  });

  it("should ignore a missing Chainwatch account during removal", async () => {
    answer("delete", accountUrl, { statuses: [404] });

    await expect(accountManager.removeChainwatchAccount()).resolves.toBeUndefined();
  });

  it("should propagate a Chainwatch account removal failure", async () => {
    answer("delete", accountUrl, { statuses: [500] });

    await expect(accountManager.removeChainwatchAccount()).rejects.toBeInstanceOf(LedgerAPI5xx);
  });

  it("should propagate a Chainwatch account request failure", async () => {
    answer("get", accountUrl, { statuses: [500] });

    await expect(accountManager.getChainwatchAccount()).rejects.toBeInstanceOf(LedgerAPI5xx);
  });

  it("should register addresses in batches of 100", async () => {
    const addresses = bc1Addresses(250);
    const sent = answer("put", addressesUrl);

    await accountManager.registerNewAddresses(addresses);

    expect(sent).toEqual([
      addresses.slice(0, 100),
      addresses.slice(100, 200),
      addresses.slice(200),
    ]);
  });

  it("should stop registering at the first failed batch", async () => {
    const sent = answer("put", addressesUrl, { statuses: [500] });

    await expect(accountManager.registerNewAddresses(bc1Addresses(150))).rejects.toBeInstanceOf(
      LedgerAPI5xx,
    );
    expect(sent).toHaveLength(1);
  });

  it("should remove addresses in batches and forget the suffixes of removed batches only", async () => {
    const addresses = bc1Addresses(150);
    accountManager.suffixes = addresses.map(address => address.slice(-4));
    const sent = answer("delete", addressesUrl, { statuses: [200, 500] });

    await expect(accountManager.removeAddresses(addresses)).rejects.toBeInstanceOf(LedgerAPI5xx);

    expect(sent).toEqual([addresses.slice(0, 100), addresses.slice(100)]);
    expect(accountManager.suffixes).toEqual(addresses.slice(100).map(address => address.slice(-4)));
  });

  it("should register only missing addresses", async () => {
    accountManager.suffixes = ["0x01"];
    const sent = answer("put", addressesUrl);

    await accountManager.registerNewAddresses(["0x01", "0x02", ""]);

    expect(sent).toEqual([["0x02"]]);
  });

  it("should remove only subscribed addresses", async () => {
    accountManager.suffixes = ["0x01"];
    const sent = answer("delete", addressesUrl);

    await accountManager.removeAddresses(["0x01", "0x02", ""]);

    expect(sent).toEqual([["0x01"]]);
  });

  it("should ignore case when matching hexadecimal addresses", async () => {
    accountManager.suffixes = ["abcd"];
    const sent = answer("put", addressesUrl);

    await accountManager.registerNewAddresses(["0x12ABCD", "0x12ABCE"]);

    expect(sent).toEqual([["0x12ABCE"]]);
  });

  it("should preserve case when matching non-hexadecimal addresses", async () => {
    accountManager.suffixes = ["AbCd"];
    const sent = answer("put", addressesUrl);

    await accountManager.registerNewAddresses(["prefixAbCd", "prefixabcd"]);

    expect(sent).toEqual([["prefixabcd"]]);
  });

  it("should register a new address after removing one with the same suffix", async () => {
    accountManager.suffixes = ["01"];
    answer("delete", addressesUrl);
    const registered = answer("put", addressesUrl);

    await accountManager.removeAddresses(["0xAA01"]);
    await accountManager.registerNewAddresses(["0xBB01"]);

    expect(registered).toEqual([["0xBB01"]]);
  });

  it("should load existing suffixes without creating an account", async () => {
    const chainwatchAccount = { suffixes: ["0x01"], monitors: [], targets: [] };
    answer("get", accountUrl, { json: chainwatchAccount });

    await expect(accountManager.loadChainwatchAccount()).resolves.toEqual(chainwatchAccount);
    expect(accountManager.suffixes).toEqual(["0x01"]);
  });

  it("should update a monitor when its confirmation count changed", async () => {
    answer("get", accountUrl, {
      json: {
        suffixes: [],
        monitors: [
          { id: 1, type: "send", confirmations: 0 },
          { id: 2, type: "receive", confirmations: 1 },
        ],
        targets: [{ id: 1, type: "braze", equipment: "user-id" }],
      },
    });
    const monitors = answer("put", monitorUrl);

    await accountManager.setupChainwatchAccount();

    expect(monitors).toEqual([{ confirmations: 1, type: "send" }]);
  });
});
