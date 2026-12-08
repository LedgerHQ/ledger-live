import { validateAddress } from "./validateAddress";

const POLKADOT_ADDRESS = "1aAfpQN3NJezGEhrGTDhoad6dXdhoSw3hTjy5C15wcQyiQh";
const WESTEND_ADDRESS = "5CWxM4P2jSh17EBBscV9XNmxynnEsAP4B5qSYTBNiU8XD7XZ";
const KUSAMA_ADDRESS = "HNZata7iMYWmk5RvZRTiAsSDhV8366zq2YGb3tLH5Upf74F";

describe("validateAddress", () => {
  it.each(["polkadot", "assethub_polkadot", "westend", "assethub_westend"])(
    "accepts a Polkadot prefix 0 address on %s",
    async currencyId => {
      expect(await validateAddress(POLKADOT_ADDRESS, { currencyId })).toBe(true);
    },
  );

  it.each(["westend", "assethub_westend"])(
    "accepts a Westend prefix 42 address on %s",
    async currencyId => {
      expect(await validateAddress(WESTEND_ADDRESS, { currencyId })).toBe(true);
    },
  );

  it.each(["polkadot", "assethub_polkadot"])(
    "rejects a Westend prefix 42 address on %s",
    async currencyId => {
      expect(await validateAddress(WESTEND_ADDRESS, { currencyId })).toBe(false);
    },
  );

  it("validates against Polkadot prefix 0 when no currency is given", async () => {
    expect(await validateAddress(POLKADOT_ADDRESS, {})).toBe(true);
    expect(await validateAddress(WESTEND_ADDRESS, {})).toBe(false);
  });

  it.each(["polkadot", "assethub_westend"])(
    "rejects an address of another network on %s",
    async currencyId => {
      expect(await validateAddress(KUSAMA_ADDRESS, { currencyId })).toBe(false);
    },
  );

  it("rejects a malformed address", async () => {
    expect(await validateAddress("ANYTHING", { currencyId: "assethub_westend" })).toBe(false);
  });
});
