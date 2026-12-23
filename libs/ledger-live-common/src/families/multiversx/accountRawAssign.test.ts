import type { OperationExtraRaw } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { getAccountRawAssignHooks } from "../../bridge/generic-coin-framework/accountRawAssign";

describe("multiversx accountRawAssign", () => {
  it("revives the staking amount as a BigNumber and keeps the other keys", async () => {
    const hooks = await getAccountRawAssignHooks("multiversx");

    const extraRaw = {
      amount: "1000000000000000000",
      contract: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhllllsajxzat",
      ledgerOpType: "UNDELEGATE",
    };

    const extra = hooks.fromOperationExtraRaw?.(extraRaw as OperationExtraRaw);

    expect(extra).toEqual({
      ...extraRaw,
      amount: new BigNumber("1000000000000000000"),
    });
    expect(hooks.toOperationExtraRaw?.(extra)).toEqual(extraRaw);
  });
});
