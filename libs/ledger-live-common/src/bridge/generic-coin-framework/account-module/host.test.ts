import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { isUtxoAccount } from "./host";

// The master public key of BIP-32 test vector 1.
const XPUB =
  "xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8";
const PUBLIC_KEY = "0339a36013301597daef41fbe593a02cc513d0b55527ec2df1050e2e8ff49c85c2";
const ADDRESS = "bcrt1q3745t8vfjutfpcvfaa3w8shuw3cll0jyev7j56";

describe("isUtxoAccount", () => {
  const bitcoin = getCryptoCurrencyById("bitcoin_regtest");

  it("sends a bitcoin account keyed on an extended public key to the UTXO module", () => {
    expect(isUtxoAccount(bitcoin, XPUB)).toBe(true);
  });

  it.each([
    ["a public key", PUBLIC_KEY],
    ["an address", ADDRESS],
    ["no key", undefined],
  ])("keeps a bitcoin account keyed on %s on the single-address module", (_, key) => {
    expect(isUtxoAccount(bitcoin, key)).toBe(false);
  });

  it("keeps an account of another family on the single-address module", () => {
    expect(isUtxoAccount(getCryptoCurrencyById("stellar"), XPUB)).toBe(false);
  });
});
