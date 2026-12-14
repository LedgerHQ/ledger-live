import { renderHookWithLiveAppProvider } from "tests/testSetup";
import { useToastsTool } from "./useToastsTool";

const mockShowBroadcastToast = jest.fn();
let mockAccounts: unknown[] = [];

jest.mock("LLD/hooks/useBroadcastOperationToast", () => ({
  useBroadcastOperationToast: () => mockShowBroadcastToast,
}));

jest.mock("LLD/hooks/redux", () => ({
  ...jest.requireActual("LLD/hooks/redux"),
  useSelector: () => mockAccounts,
}));

describe("useToastsTool", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAccounts = [];
  });

  it("is unavailable and says why when no account has an operation", () => {
    mockAccounts = [{ id: "empty", type: "Account", operations: [] }];

    const { result } = renderHookWithLiveAppProvider(() => useToastsTool());

    expect(result.current.broadcast.unavailableReason).toEqual(expect.any(String));
    expect(result.current.broadcast.unavailableReason).not.toBe("");
  });

  it("shows the real broadcast toast for the first operation it finds", () => {
    mockAccounts = [
      { id: "empty", type: "Account", operations: [] },
      { id: "account", type: "Account", operations: [{ id: "op-1" }, { id: "op-2" }] },
    ];

    const { result } = renderHookWithLiveAppProvider(() => useToastsTool());
    result.current.broadcast.onShow();

    expect(result.current.broadcast.unavailableReason).toBeNull();
    expect(mockShowBroadcastToast).toHaveBeenCalledWith({
      operationId: "op-1",
      accountId: "account",
      parentId: undefined,
      onDetailsClick: expect.any(Function),
    });
  });

  it("gives the parent account of a token account", () => {
    mockAccounts = [
      { id: "token", type: "TokenAccount", parentId: "parent", operations: [{ id: "op-1" }] },
    ];

    const { result } = renderHookWithLiveAppProvider(() => useToastsTool());
    result.current.broadcast.onShow();

    expect(mockShowBroadcastToast).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: "token", parentId: "parent" }),
    );
  });
});
