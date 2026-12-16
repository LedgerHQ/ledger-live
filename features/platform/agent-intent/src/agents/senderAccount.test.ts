import { findSenderAccount } from "./senderAccount";

const evmAccount = {
  accountUUID: "evm",
  descriptor: { network: "ethereum", key: "0xAbCdEf0000000000000000000000000000000001" },
};
const sepoliaAccount = {
  accountUUID: "sepolia",
  descriptor: { network: "ethereum_sepolia", key: evmAccount.descriptor.key },
};
const solanaAccount = {
  accountUUID: "solana",
  descriptor: { network: "solana", key: "So1anaAddre55CaseSensitive" },
};
const accounts = [evmAccount, sepoliaAccount, solanaAccount];

describe("findSenderAccount", () => {
  it("should match an EVM sender sent lowercase without 0x", () => {
    expect(
      findSenderAccount(accounts, {
        network: "ethereum",
        sender: "abcdef0000000000000000000000000000000001",
      }),
    ).toBe(evmAccount);
  });

  it("should match the account of the intent's network only", () => {
    expect(
      findSenderAccount(accounts, {
        network: "ethereum_sepolia",
        sender: "0xabcdef0000000000000000000000000000000001",
      }),
    ).toBe(sepoliaAccount);
  });

  it("should compare Solana addresses exactly", () => {
    expect(
      findSenderAccount(accounts, { network: "solana", sender: "So1anaAddre55CaseSensitive" }),
    ).toBe(solanaAccount);
    expect(
      findSenderAccount(accounts, { network: "solana", sender: "so1anaaddre55casesensitive" }),
    ).toBeUndefined();
  });

  it("should match nothing on a network Agent Intent does not support", () => {
    expect(
      findSenderAccount([{ descriptor: { network: "bitcoin", key: "bc1q" } }], {
        network: "bitcoin",
        sender: "bc1q",
      }),
    ).toBeUndefined();
  });
});
