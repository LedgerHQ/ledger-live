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

  it("sends the tracking plan toggles, as mandatory", () => {
    trackPrivacyToggle("bugReports", true);
    trackPrivacyToggle("appPerformance", false);
    trackPrivacyToggle("personalizedExperience", true);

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

  it("sends nothing for the shared Analytics toggle, which the tracking plan does not name", () => {
    trackPrivacyToggle("analytics", true);

    expect(track).not.toHaveBeenCalled();
  });
});

describe("trackPrivacyPolicyOpen", () => {
  beforeEach(() => jest.mocked(track).mockClear());

  it("sends the tracking plan button", () => {
    trackPrivacyPolicyOpen();

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button: "privacy policy", page: "Page Settings Privacy" }],
    ]);
  });
});

describe("getPrivacyStateEvents", () => {
  it("names no state when the consents are separate", () => {
    expect(getPrivacyStateEvents(values({ bugReports: false }))).toEqual([]);
  });

  it("names the mandatory Analytics state when one toggle holds both consents", () => {
    expect(getPrivacyStateEvents(values({ separateAnalyticsConsents: false }))).toEqual([
      { id: "analytics", event: "AnalyticsEnabled", mandatory: true },
    ]);
    expect(
      getPrivacyStateEvents(
        values({ separateAnalyticsConsents: false, personalizedRecommendations: false }),
      ),
    ).toEqual([{ id: "analytics", event: "AnalyticsDisabled", mandatory: true }]);
  });
});
