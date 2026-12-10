import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import { prepareSwap } from "@features/platform-agent-intent/swap";
import type { Account } from "@ledgerhq/types-live";
import { renderHook } from "@tests/test-renderer";
import { useAgentIntentSwapPreparation } from "./useAgentIntentSwapPreparation";

jest.mock("@features/platform-agent-intent/swap", () => ({
  ...jest.requireActual("@features/platform-agent-intent/swap"),
  prepareSwap: jest.fn(),
}));

const ACCOUNT = { id: "js:2:ethereum:0x71C7" } as Account;
const CRAFT_PARAMETERS = {
  recipient: "0x1111111111111111111111111111111111111111",
  data: "0xabcd",
  amount: 1n,
  gasLimit: 21_000,
};
const NEVER_ABORTED = new AbortController().signal;

beforeEach(() => {
  jest.mocked(prepareSwap).mockReset();
});

describe("useAgentIntentSwapPreparation", () => {
  it("should prepare nothing for a send", () => {
    const { result } = renderHook(() => useAgentIntentSwapPreparation(undefined, ACCOUNT));

    expect(result.current).toBeUndefined();
  });

  it("should give the orchestration the swap's craft parameters", async () => {
    const operation = mockSwapOperation();
    jest
      .mocked(prepareSwap)
      .mockResolvedValue({ quote: {} as never, craftParameters: CRAFT_PARAMETERS });
    const { result } = renderHook(() => useAgentIntentSwapPreparation(operation, ACCOUNT));

    await expect(result.current!(NEVER_ABORTED)).resolves.toEqual(CRAFT_PARAMETERS);
    expect(prepareSwap).toHaveBeenCalledWith(
      operation,
      expect.objectContaining({ fetchQuoteRows: expect.any(Function) }),
      NEVER_ABORTED,
    );
  });
});
