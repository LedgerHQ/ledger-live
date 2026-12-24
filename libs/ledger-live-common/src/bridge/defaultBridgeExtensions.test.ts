import type { Account } from "@ledgerhq/types-live";
import { defaultBridgeExtensions, defaultClearAccount } from "./defaultBridgeExtensions";

describe("defaultBridgeExtensions", () => {
  const account = {} as Account;

  it("rejects an edit transaction patch request", async () => {
    await expect(
      defaultBridgeExtensions.getEditTransactionPatch({
        account,
        newTransaction: {},
        editType: "speedup",
      } as never),
    ).rejects.toThrow("getEditTransactionPatch is not supported for this currency");
  });

  it("rejects a transaction confirmation request", async () => {
    await expect(defaultBridgeExtensions.isTransactionConfirmed({} as never)).rejects.toThrow(
      "isTransactionConfirmed is not supported for this currency",
    );
  });

  it("reports no minimum funds to cancel or speed up", async () => {
    await expect(defaultBridgeExtensions.hasMinimumFundsToCancel({} as never)).resolves.toBe(false);
    await expect(defaultBridgeExtensions.hasMinimumFundsToSpeedUp({} as never)).resolves.toBe(
      false,
    );
  });
});

describe("defaultClearAccount", () => {
  it("clears the account module state with the operations", () => {
    const account = {
      type: "Account",
      operations: [{}],
      accountModule: { state: { version: 3, data: {} } },
    } as unknown as Account;

    const cleared = defaultClearAccount(account);

    expect(cleared.operations).toEqual([]);
    expect(cleared).not.toHaveProperty("accountModule");
  });
});
