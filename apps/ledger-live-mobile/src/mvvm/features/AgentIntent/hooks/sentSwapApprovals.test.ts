import { act, renderHook } from "@tests/test-renderer";
import { recordSentSwapApproval, useSentSwapApproval } from "./sentSwapApprovals";

const SENT = { intentId: "intent-1", sentAt: 1_000, amount: "10", units: 10n };

describe("useSentSwapApproval", () => {
  it("should give the approval recorded under its key, and follow its updates", () => {
    const { result } = renderHook(() => useSentSwapApproval("owner:token:spender:approval"));
    expect(result.current).toBeUndefined();

    act(() => recordSentSwapApproval("owner:token:spender:approval", SENT));
    expect(result.current).toEqual(SENT);

    act(() => recordSentSwapApproval("owner:token:spender:approval", { ...SENT, confirmed: true }));
    expect(result.current).toEqual({ ...SENT, confirmed: true });
  });

  it("should give nothing without a key", () => {
    act(() => recordSentSwapApproval("other:approval", SENT));
    const { result } = renderHook(() => useSentSwapApproval(undefined));

    expect(result.current).toBeUndefined();
  });
});
