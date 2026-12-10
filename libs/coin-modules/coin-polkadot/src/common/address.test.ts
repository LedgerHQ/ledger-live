import { isSameAccount, isValidAddress } from "./address";

describe("isValidAddress", () => {
  // This test can be used as a way to validate data test address
  it("returns true with a valid address", () => {
    const address = "16VZ9duXPsEmdBxFtYJRq4bYbZMR7a9dEnSur9CXcnfthrRV";

    const isValid = isValidAddress(address);

    expect(isValid).toBe(true);
  });

  it("returns false with a invalid address", () => {
    const address = "ANYTHING";

    const isValid = isValidAddress(address);

    expect(isValid).toBe(false);
  });
});

describe("isSameAccount", () => {
  const POLKADOT_ADDRESS = "12YA86tRQhHgwU3SSj56aesUKB7GKvdnZTTTXRop4vd3YgDV";

  it("returns true for the same key encoded with another SS58 prefix", () => {
    expect(
      isSameAccount(POLKADOT_ADDRESS, "5DbrymdMYv2DVw2vV626SW3KTZ7cdd5eUxiyN8pTWqbXNN4o"),
    ).toBe(true);
  });

  it("returns false for another account", () => {
    expect(
      isSameAccount(POLKADOT_ADDRESS, "15oodc5d8DWJodZhTD6qsxxSQRYWhdkWCrwqNHajDirXRrAD"),
    ).toBe(false);
  });

  it("returns false when an address cannot be decoded", () => {
    expect(isSameAccount(POLKADOT_ADDRESS, "ANYTHING")).toBe(false);
  });
});
