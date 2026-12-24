import { isLocalOnlyNetwork } from "./localOnly";

describe("isLocalOnlyNetwork", () => {
  it.each(["zcash", "zcash_testnet", "zcash_regtest"])("keeps %s local", network => {
    expect(isLocalOnlyNetwork(network)).toBe(true);
  });

  it.each(["bitcoin", "ethereum"])("lets %s reach a remote backend", network => {
    expect(isLocalOnlyNetwork(network)).toBe(false);
  });
});
