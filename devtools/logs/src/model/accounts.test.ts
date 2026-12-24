import { buildAppJson, parseAccountId, shortenAddress } from "./accounts";

const ADDRESS = "0x000000000000000000000000000000000000dEaD";

describe("parseAccountId", () => {
  it("reads the currency, the address and its explorer", () => {
    const account = parseAccountId(`js:2:ethereum:${ADDRESS}:`);
    expect(account).toMatchObject({ currencyId: "ethereum", xpubOrAddress: ADDRESS });
    expect(account?.currency?.name).toBe("Ethereum");
    expect(account?.explorerUrl).toContain(ADDRESS);
  });

  it("has no explorer for an xpub, which explorers cannot open", () => {
    const account = parseAccountId("js:2:bitcoin:xpub-not-a-real-one:native_segwit");
    expect(account).toMatchObject({ derivation: "native_segwit", explorerUrl: undefined });
  });

  it.each(["aptos", "concordium", "internet_computer", "kaspa", "ton", "zcash"])(
    "never sends the key of a %s account to an explorer",
    currencyId => {
      const account = parseAccountId(`js:2:${currencyId}:not-a-real-key:`);
      expect(account?.currency).toBeDefined();
      expect(account?.explorerUrl).toBeUndefined();
    },
  );

  it("keeps an unknown currency and restores the colons of an address", () => {
    const account = parseAccountId("js:2:gone:a~!colons!~b:");
    expect(account).toMatchObject({ currency: undefined, xpubOrAddress: "a::b" });
  });

  it("reads nothing from another text", () => {
    expect(parseAccountId("hello")).toBeUndefined();
  });
});

describe("shortenAddress", () => {
  it("keeps short addresses whole", () => {
    expect(shortenAddress("short")).toBe("short");
    expect(shortenAddress(ADDRESS)).toBe("0x000000...0000dEaD");
  });
});

describe("buildAppJson", () => {
  it("holds the accounts, watch only", () => {
    const account = parseAccountId(`js:2:ethereum:${ADDRESS}:`);
    const appJson = JSON.parse(buildAppJson(account ? [account] : []));
    expect(appJson.data.settings.hasCompletedOnboarding).toBe(true);
    expect(appJson.data.accounts).toHaveLength(1);
    expect(appJson.data.accounts[0].data).toMatchObject({
      id: `js:2:ethereum:${ADDRESS}:`,
      currencyId: "ethereum",
      freshAddress: ADDRESS,
      balance: "0",
    });
  });
});
