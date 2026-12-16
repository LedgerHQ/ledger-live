import { getStateFromPath } from "@react-navigation/native";
import { handleAgentIntentDeeplink } from "../handleAgentIntentDeeplink";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  getStateFromPath: jest.fn(),
}));

const mockGetStateFromPath = jest.mocked(getStateFromPath);

const INTENT_ID = "0f4c8f3e-6a3b-4b52-9f64-3d5f7a3c1b2e";

describe("handleAgentIntentDeeplink", () => {
  const config = { screens: {} } as Parameters<typeof getStateFromPath>[1];
  const state = { routes: [{ name: "State" }] };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetStateFromPath.mockReturnValue(state);
  });

  it("should fall back to the portfolio when the feature is disabled", () => {
    const result = handleAgentIntentDeeplink({
      isAgentIntentEnabled: false,
      canOpenIntents: true,
      pathname: `/intents/${INTENT_ID}`,
      config,
    });

    expect(mockGetStateFromPath).toHaveBeenCalledWith("portfolio", config);
    expect(result).toBe(state);
  });

  it.each([
    "",
    "/",
    "/agents",
    "/agents/new/extra",
    "/intents",
    "/intents/",
    "/intents/not-a-uuid",
    "/other",
  ])("should open the Agent Intent screen for %p", pathname => {
    handleAgentIntentDeeplink({
      isAgentIntentEnabled: true,
      canOpenIntents: true,
      pathname,
      config,
    });

    expect(mockGetStateFromPath).toHaveBeenCalledWith("agent-intent", config);
  });

  it.each([`/intents/${INTENT_ID}`, `/intents/${INTENT_ID}/`])(
    "should open the request for %p",
    pathname => {
      handleAgentIntentDeeplink({
        isAgentIntentEnabled: true,
        canOpenIntents: true,
        pathname,
        config,
      });

      expect(mockGetStateFromPath).toHaveBeenCalledWith(
        `agent-intent/intents/${INTENT_ID}`,
        config,
      );
    },
  );

  it("should open the agents landing page for a request while the wallet has no Agent Intent identity", () => {
    handleAgentIntentDeeplink({
      isAgentIntentEnabled: true,
      canOpenIntents: false,
      pathname: `/intents/${INTENT_ID}`,
      config,
    });

    expect(mockGetStateFromPath).toHaveBeenCalledWith("agent-intent", config);
    expect(mockGetStateFromPath).toHaveBeenCalledTimes(1);
  });

  it.each(["/agents/new", "/agents/new/"])("should open the enrollment review for %p", pathname => {
    handleAgentIntentDeeplink({
      isAgentIntentEnabled: true,
      canOpenIntents: false,
      pathname,
      search: "?v=2&publicKey=02ab&name=Portfolio%20Bot",
      config,
    });

    expect(mockGetStateFromPath).toHaveBeenCalledWith(
      "agent-intent/agents/new?v=2&publicKey=02ab&name=Portfolio%20Bot",
      config,
    );
  });
});
