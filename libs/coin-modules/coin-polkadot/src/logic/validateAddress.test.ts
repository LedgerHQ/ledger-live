import { polkadotDefaults } from "../config";
import { polkadotMainnetConfigValue } from "../test/config.fixture";
import { validateAddress } from "./validateAddress";

const POLKADOT_ADDRESS = "1aAfpQN3NJezGEhrGTDhoad6dXdhoSw3hTjy5C15wcQyiQh";
const WESTEND_ADDRESS = "5CWxM4P2jSh17EBBscV9XNmxynnEsAP4B5qSYTBNiU8XD7XZ";
const KUSAMA_ADDRESS = "HNZata7iMYWmk5RvZRTiAsSDhV8366zq2YGb3tLH5Upf74F";

describe("validateAddress", () => {
  it.each(["polkadot", "assethub_polkadot", "westend", "assethub_westend"] as const)(
    "accepts a Polkadot prefix 0 address on %s",
    async currencyId => {
      expect(await validateAddress(polkadotDefaults[currencyId], POLKADOT_ADDRESS)).toBe(true);
    },
  );

  it.each(["westend", "assethub_westend"] as const)(
    "accepts a Westend prefix 42 address on %s",
    async currencyId => {
      expect(await validateAddress(polkadotDefaults[currencyId], WESTEND_ADDRESS)).toBe(true);
    },
  );

  it.each(["polkadot", "assethub_polkadot"] as const)(
    "rejects a Westend prefix 42 address on %s",
    async currencyId => {
      expect(await validateAddress(polkadotDefaults[currencyId], WESTEND_ADDRESS)).toBe(false);
    },
  );

  it("validates against Polkadot prefix 0 when the network sets no prefix", async () => {
    expect(await validateAddress(polkadotMainnetConfigValue, POLKADOT_ADDRESS)).toBe(true);
    expect(await validateAddress(polkadotMainnetConfigValue, WESTEND_ADDRESS)).toBe(false);
  });

  it.each(["polkadot", "assethub_westend"] as const)(
    "rejects an address of another network on %s",
    async currencyId => {
      expect(await validateAddress(polkadotDefaults[currencyId], KUSAMA_ADDRESS)).toBe(false);
    },
  );

  it("rejects a malformed address", async () => {
    expect(await validateAddress(polkadotDefaults.assethub_westend, "ANYTHING")).toBe(false);
  });
});
