import { track } from "@shared/analytics";
import { trackNotificationToggle, trackOsPermissionBannerPress } from "./tracking";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

beforeEach(() => jest.mocked(track).mockClear());

describe("trackNotificationToggle", () => {
  it.each([
    ["areNotificationsAllowed", "allow notifications"],
    ["announcementsCategory", "announcements"],
    ["largeMoverCategory", "price alerts"],
    ["transactionsAlertsCategory", "transaction alerts"],
    ["totalMarketCap", "total market cap"],
    ["topGainersLosers", "top gainers losers"],
  ] as const)("sends the tracking plan toggle name for %s", (key, toggle) => {
    trackNotificationToggle(key, false);

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle, enabled: false, page: "Page Settings Notifications" },
        { mandatory: false },
      ],
    ]);
  });
});

describe("trackOsPermissionBannerPress", () => {
  it("sends button_clicked for the enable notifications banner", () => {
    trackOsPermissionBannerPress();

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button: "enable notifications", page: "Page Settings Notifications" }],
    ]);
  });
});
