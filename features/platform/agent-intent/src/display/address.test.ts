import { formatIntentAddress } from "./address";

describe("formatIntentAddress", () => {
  it.each([
    ["71c7656ec7ab88b098defb751b7401b5f6d8976f", "0x71c7656ec7ab88b098defb751b7401b5f6d8976f"],
    ["0x71C7656EC7ab88b098defB751B7401B5f6d8976F", "0x71C7656EC7ab88b098defB751B7401B5f6d8976F"],
    ["0X71c7656ec7ab88b098defb751b7401b5f6d8976f", "0x71c7656ec7ab88b098defb751b7401b5f6d8976f"],
  ])("should show the EVM address %s with one 0x", (address, expected) => {
    expect(formatIntentAddress(address, "ethereum")).toBe(expected);
  });

  it("should keep a Solana address as it was signed", () => {
    expect(formatIntentAddress("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "solana")).toBe(
      "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    );
  });
});
