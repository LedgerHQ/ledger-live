import { track } from "@shared/analytics";
import { getPrivacyStateEvents, trackPrivacyPolicyOpen, trackPrivacyToggle } from "./tracking";
import type { PrivacySettingsValues } from "./types";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const values = (overrides: Partial<PrivacySettingsValues> = {}): PrivacySettingsValues => ({
  bugReports: true,
  analytics: true,
  personalizedRecommendations: true,
  separateAnalyticsConsents: true,
  ...overrides,
});

describe("trackPrivacyToggle", () => {
  beforeEach(() => jest.mocked(track).mockClear());

  it("sends the desktop analytics toggle events as mandatory", () => {
    trackPrivacyToggle("appPerformance", true, "desktop");
    trackPrivacyToggle("personalizedExperience", false, "desktop");

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle: "Analytics", enabled: true, page: "settings general" },
        { mandatory: true },
      ],
      [
        "toggle_clicked",
        { toggle: "personalised recommendations", enabled: false, page: "settings general" },
        { mandatory: true },
      ],
    ]);
  });

  it("sends the tracking plan toggles on mobile, as mandatory", () => {
    trackPrivacyToggle("bugReports", true, "mobile");
    trackPrivacyToggle("appPerformance", false, "mobile");
    trackPrivacyToggle("personalizedExperience", true, "mobile");

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle: "bug reports", enabled: true, page: "Page Settings Privacy" },
        { mandatory: true },
      ],
      [
        "toggle_clicked",
        { toggle: "app performance", enabled: false, page: "Page Settings Privacy" },
        { mandatory: true },
      ],
      [
        "toggle_clicked",
        { toggle: "personalised recommendations", enabled: true, page: "Page Settings Privacy" },
        { mandatory: true },
      ],
    ]);
  });

  it("sends nothing for Bug reports and the shared Analytics toggle on desktop", () => {
    trackPrivacyToggle("bugReports", true, "desktop");
    trackPrivacyToggle("analytics", true, "desktop");

    expect(track).not.toHaveBeenCalled();
  });

  it("sends nothing for the shared Analytics toggle on mobile, which never shows it", () => {
    trackPrivacyToggle("analytics", true, "mobile");

    expect(track).not.toHaveBeenCalled();
  });
});

describe("trackPrivacyPolicyOpen", () => {
  beforeEach(() => jest.mocked(track).mockClear());

  it("sends the tracking plan button on mobile", () => {
    trackPrivacyPolicyOpen("mobile");

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button: "privacy policy", page: "Page Settings Privacy" }],
    ]);
  });

  it("sends nothing on desktop, where the linking provider tracks the link", () => {
    trackPrivacyPolicyOpen("desktop");

    expect(track).not.toHaveBeenCalled();
  });
});

describe("getPrivacyStateEvents", () => {
  it("names the bug reports state on desktop when consents are separate", () => {
    expect(getPrivacyStateEvents(values({ bugReports: false }), "desktop")).toEqual([
      { id: "bugReports", event: "ReportBugsDisabled" },
    ]);
  });

  it("adds the mandatory Analytics state on desktop when one toggle holds both consents", () => {
    expect(getPrivacyStateEvents(values({ separateAnalyticsConsents: false }), "desktop")).toEqual([
      { id: "bugReports", event: "ReportBugsEnabled" },
      { id: "analytics", event: "AnalyticsEnabled", mandatory: true },
    ]);
    expect(
      getPrivacyStateEvents(
        values({ separateAnalyticsConsents: false, personalizedRecommendations: false }),
        "desktop",
      ),
    ).toContainEqual({ id: "analytics", event: "AnalyticsDisabled", mandatory: true });
  });

  it("names no state on mobile, where the tracking plan toggles replace them", () => {
    expect(getPrivacyStateEvents(values(), "mobile")).toEqual([]);
  });
});
