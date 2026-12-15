import { agentIntentReviewerApi } from "@domain/api-agent-intent";
import { renderHook } from "@tests/test-renderer";
import { useAgentIntentAgentHistoryScreenViewModel } from "./useAgentIntentAgentHistoryScreenViewModel";

let mockFocus: () => void = () => undefined;
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { agentPubkey: "agent-pubkey" } }),
  useFocusEffect: (callback: () => void) => {
    mockFocus = callback;
  },
}));

const mockDispatch = jest.fn();
jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));

const REFRESH_INTENT_LIST = agentIntentReviewerApi.util.invalidateTags([
  { type: "AgentIntent", id: "LIST" },
]);

describe("useAgentIntentAgentHistoryScreenViewModel", () => {
  beforeEach(() => mockDispatch.mockClear());

  it("should not refresh the history on the first focus", () => {
    renderHook(() => useAgentIntentAgentHistoryScreenViewModel());

    mockFocus();

    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it("should refresh the history when coming back from a request", () => {
    renderHook(() => useAgentIntentAgentHistoryScreenViewModel());

    mockFocus();
    mockFocus();

    expect(mockDispatch).toHaveBeenCalledTimes(1);
    expect(mockDispatch).toHaveBeenCalledWith(REFRESH_INTENT_LIST);
  });
});
