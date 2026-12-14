import { DdRum } from "@datadog/mobile-react-native";
import { DdRumReactNavigationTracking } from "@datadog/mobile-react-navigation";
import { viewTrackingPredicate } from "./datadog";

jest.mock("@datadog/mobile-react-native", () => ({
  DdRum: { startView: jest.fn(), stopView: jest.fn() },
  InternalLog: { log: jest.fn() },
  SdkVerbosity: {},
}));
jest.mock("./const", () => ({ ScreenName: { Portfolio: "Portfolio" } }));
jest.mock("./utils/datadogUtils", () => ({ buildFeatureFlagTags: jest.fn(() => ({})) }));

const swapTab = { key: "SwapTab-key", name: "SwapTab" };
const portfolio = { key: "Portfolio-key", name: "Portfolio" };

function createNavigationRef(initialRoute: typeof swapTab) {
  let currentRoute = initialRoute;
  let onStateChange = () => {};
  const navigationRef = {
    addListener: (_: string, listener: () => void) => {
      onStateChange = listener;
    },
    removeListener: jest.fn(),
    getCurrentRoute: () => currentRoute,
  };
  const navigate = (route: typeof swapTab) => {
    currentRoute = route;
    onStateChange();
  };
  return { navigationRef, navigate };
}

const startedViewNames = () => jest.mocked(DdRum.startView).mock.calls.map(([, name]) => name);

describe("view tracking", () => {
  afterEach(() => {
    DdRumReactNavigationTracking._resetInternalStateForTesting();
    jest.clearAllMocks();
  });

  it("leaves Portfolio to its manual view and tracks the tab revisited after it", () => {
    const { navigationRef, navigate } = createNavigationRef(swapTab);
    // @ts-expect-error partial navigation container
    DdRumReactNavigationTracking.startTrackingViews(navigationRef, { viewTrackingPredicate });

    navigate(portfolio);
    navigate(swapTab);

    expect(startedViewNames()).toEqual(["SwapTab", "SwapTab"]);
  });
});
