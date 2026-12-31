import { TEST_ADDRESSES } from "../../test/fixtures";
import {
  estimateFees,
  FILECOIN_ESTIMATION_FAILED_PARAMETER,
  FILECOIN_GAS_LIMIT_PARAMETER,
} from "./estimateFees";

describe("estimateFees (integration)", () => {
  it("returns a FeeEstimation with value > 0 and gas parameters for native intent", async () => {
    // A self-send: the recipient must be a valid address for the network to simulate the message.
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: TEST_ADDRESSES.F1_ADDRESS,
      recipient: TEST_ADDRESSES.F1_ADDRESS,
      amount: 1n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };

    const result = await estimateFees(intent);

    expect(result.parameters).not.toHaveProperty(FILECOIN_ESTIMATION_FAILED_PARAMETER);
    expect(typeof result.value).toBe("bigint");
    expect(result.value).toBeGreaterThan(0n);
    expect(typeof result.parameters!["gasFeeCap"]).toBe("string");
    expect(typeof result.parameters![FILECOIN_GAS_LIMIT_PARAMETER]).toBe("string");
    expect(typeof result.parameters!["gasPremium"]).toBe("string");
  });
});
