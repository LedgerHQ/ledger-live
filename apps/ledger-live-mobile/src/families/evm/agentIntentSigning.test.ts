import BigNumber from "bignumber.js";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Account } from "@ledgerhq/types-live";
import agentIntentSigning from "./agentIntentSigning";

jest.mock("@ledgerhq/live-common/bridge/index", () => ({ getAccountBridge: jest.fn() }));

const SENDER = "d8da6bf26964af9d7eed9e03e53415d37aa96045";

describe("agentIntentSigning.contractCallTransaction", () => {
  it("should call the contract with the calldata and no value", async () => {
    const bridge = {
      createTransaction: jest.fn(() => ({ family: "evm" })),
      updateTransaction: jest.fn((transaction: object, patch: object) => ({
        ...transaction,
        ...patch,
      })),
    };
    jest.mocked(getAccountBridge).mockResolvedValue(bridge as never);
    const account = { id: "js:2:ethereum:0x71C7" } as Account;

    const transaction = await agentIntentSigning.contractCallTransaction?.(account, {
      to: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
      data: "0x095ea7b3",
    });

    expect(transaction).toEqual({
      family: "evm",
      recipient: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
      amount: new BigNumber(0),
      data: Buffer.from("095ea7b3", "hex"),
    });
  });
});

describe("agentIntentSigning.isSender", () => {
  it.each([
    ["a prefixed address", `0x${SENDER}`],
    ["an uppercase prefix", `0X${SENDER}`],
    ["a checksummed address", "0xD8dA6BF26964aF9D7eEd9e03E53415D37aA96045"],
  ])("should match the bare lowercase sender for %s", (_name, address) => {
    expect(agentIntentSigning.isSender(address, SENDER)).toBe(true);
  });

  it("should match a prefixed sender", () => {
    expect(agentIntentSigning.isSender(SENDER, `0x${SENDER}`)).toBe(true);
  });

  it("should not match another address", () => {
    expect(agentIntentSigning.isSender(`0x${SENDER}`, "a".repeat(40))).toBe(false);
  });
});
