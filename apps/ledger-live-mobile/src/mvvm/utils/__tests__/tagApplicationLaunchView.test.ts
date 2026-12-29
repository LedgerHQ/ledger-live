import { DdRum } from "@datadog/mobile-react-native";
import { getLaunchVisibility } from "@shared/native-performance";
import {
  LATE_FIRST_SCREEN_MS,
  resetApplicationLaunchViewTagForTests,
  tagApplicationLaunchView,
} from "../tagApplicationLaunchView";

jest.mock("@shared/native-performance", () => ({ getLaunchVisibility: jest.fn() }));
jest.mock("@datadog/mobile-react-native", () => ({ DdRum: { addViewAttributes: jest.fn() } }));

const mockGetLaunchVisibility = jest.mocked(getLaunchVisibility);
const shownOnLaunch = { shownAfterMs: 600, backgroundMs: 0, isVisible: true };

describe("tagApplicationLaunchView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetApplicationLaunchViewTagForTests();
    mockGetLaunchVisibility.mockReturnValue(shownOnLaunch);
  });

  it("tags a launch shown right away and never hidden as not interrupted", () => {
    tagApplicationLaunchView();

    expect(DdRum.addViewAttributes).toHaveBeenCalledWith({
      launch: { shown_after_ms: 600, background_ms: 0, interrupted: false },
    });
  });

  it("tags a launch whose first screen came later than Datadog's warm start gap as interrupted", () => {
    mockGetLaunchVisibility.mockReturnValue({
      ...shownOnLaunch,
      shownAfterMs: LATE_FIRST_SCREEN_MS + 1,
    });

    tagApplicationLaunchView();

    expect(DdRum.addViewAttributes).toHaveBeenCalledWith({
      launch: { shown_after_ms: LATE_FIRST_SCREEN_MS + 1, background_ms: 0, interrupted: true },
    });
  });

  it("tags a launch that went to the background as interrupted", () => {
    mockGetLaunchVisibility.mockReturnValue({ ...shownOnLaunch, backgroundMs: 45_000 });

    tagApplicationLaunchView();

    expect(DdRum.addViewAttributes).toHaveBeenCalledWith({
      launch: { shown_after_ms: 600, background_ms: 45_000, interrupted: true },
    });
  });

  it("tags a launch hidden right now as interrupted", () => {
    mockGetLaunchVisibility.mockReturnValue({ ...shownOnLaunch, isVisible: false });

    tagApplicationLaunchView();

    expect(DdRum.addViewAttributes).toHaveBeenCalledWith({
      launch: expect.objectContaining({ interrupted: true }),
    });
  });

  it("tags a launch with no screen shown yet as interrupted, without a first screen time", () => {
    mockGetLaunchVisibility.mockReturnValue({
      shownAfterMs: null,
      backgroundMs: 0,
      isVisible: false,
    });

    tagApplicationLaunchView();

    expect(DdRum.addViewAttributes).toHaveBeenCalledWith({
      launch: { background_ms: 0, interrupted: true },
    });
  });

  it("does not tag when the launch visibility is not measured", () => {
    mockGetLaunchVisibility.mockReturnValue(null);

    tagApplicationLaunchView();

    expect(DdRum.addViewAttributes).not.toHaveBeenCalled();
  });

  it("does not tag when the native read fails", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    mockGetLaunchVisibility.mockImplementation(() => {
      throw new Error("native failure");
    });

    expect(() => tagApplicationLaunchView()).not.toThrow();
    expect(DdRum.addViewAttributes).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith("Could not read the launch visibility", expect.any(Error));
    warn.mockRestore();
  });

  it("reads and tags only once per run, the launch view being gone after the first view", () => {
    tagApplicationLaunchView();
    tagApplicationLaunchView();

    expect(mockGetLaunchVisibility).toHaveBeenCalledTimes(1);
    expect(DdRum.addViewAttributes).toHaveBeenCalledTimes(1);
  });
});
