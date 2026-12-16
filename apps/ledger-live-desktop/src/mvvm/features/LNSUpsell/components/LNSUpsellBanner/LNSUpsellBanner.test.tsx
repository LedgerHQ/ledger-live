/**
 * @jest-environment jsdom
 */

import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import { LARGE_SCREEN_UPSELL_UTM } from "@features/flow-large-screen-upsell";
import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { openURL } from "~/renderer/linking";
import { track, trackPage } from "@shared/analytics";
import { BANNER_PLACEMENT_BY_LOCATION } from "LLD/features/LNSUpsell/types";
import { LNSUpsellBanner } from ".";
import { t } from "~/renderer/i18n/init";

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));
jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

const DEFAULT_DISCOUNT_PERCENT = Math.round(
  (FEATURE_FLAGS_DEFAULTS.largeScreenUpsell.params?.discount ?? 0) * 100,
);

const OPTED_IN_ANALYTICS_PROPS = {
  deviceModel: "lns",
  personalRecoOptIn: true,
  offerType: "discount",
  platform: "lwd",
} as const;

const OPTED_OUT_ANALYTICS_PROPS = {
  deviceModel: "lns",
  personalRecoOptIn: false,
  offerType: "none",
  platform: "lwd",
} as const;

type SharedAnalyticsProps = {
  deviceModel: "lns" | "lnsp" | "lnx";
  personalRecoOptIn: boolean;
  offerType: "discount" | "none";
  platform: "lwd";
};

function daysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function expectUpgradeClickTracking(pageName: string, sharedProps: SharedAnalyticsProps) {
  expect(track).toHaveBeenCalledWith("button_clicked", {
    button: "upgrade",
    page: pageName,
    ...sharedProps,
  });
  expect(track).toHaveBeenCalledWith("deeplink_clicked", {
    page: pageName,
    deeplinkSource: LARGE_SCREEN_UPSELL_UTM.sourceByPlatform.desktop,
    deeplinkMedium: LARGE_SCREEN_UPSELL_UTM.medium,
    deeplinkCampaign: LARGE_SCREEN_UPSELL_UTM.campaign,
    ...sharedProps,
  });
}

const discount = { discount: DEFAULT_DISCOUNT_PERCENT };
const copy = {
  upgradeCta: t("lnsUpsell.opted_in.cta"),
  optedInTitle: t("lnsUpsell.opted_in.title"),
  optedInDescription: t("lnsUpsell.opted_in.description", discount),
  optedInNanoSTitle: t("lnsUpsell.opted_in.nanoS.title"),
  optedInNanoSDescription: t("lnsUpsell.opted_in.nanoS.description", discount),
  optedOutCta: t("lnsUpsell.opted_out.cta"),
  optedOutNanoSTitle: t("lnsUpsell.opted_out.nanoS.title"),
  optedOutNanoSDescription: t("lnsUpsell.opted_out.nanoS.description"),
};

describe("LNSUpsellBanner", () => {
  beforeEach(() => {
    jest.mocked(openURL).mockClear();
    jest.mocked(track).mockClear();
    jest.mocked(trackPage).mockClear();
  });

  describe.each([
    {
      location: "accounts",
      page: "Accounts",
      bannerPageName: "banner upsell portfolio",
      utmContent: LARGE_SCREEN_UPSELL_UTM.content.portfolio_banner,
    },
    {
      location: "manager",
      page: "Manager",
      bannerPageName: "banner upsell my ledger",
      utmContent: LARGE_SCREEN_UPSELL_UTM.content.my_ledger_banner,
    },
    {
      location: "portfolio",
      page: "Portfolio",
      bannerPageName: "banner upsell portfolio",
      utmContent: LARGE_SCREEN_UPSELL_UTM.content.portfolio_banner,
    },
    {
      location: "notification_center",
      page: "NotificationPanel",
      bannerPageName: "banner upsell notification center",
      utmContent: LARGE_SCREEN_UPSELL_UTM.content.notif_banner,
    },
  ] as const)("on the $page page", ({ location, bannerPageName, utmContent }) => {
    it("should not render if the feature flag is disabled", () => {
      renderBanner({ ffEnabled: false });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should not render if the location param is disabled on the feature flag", () => {
      renderBanner({ ffLocationEnabled: false });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should not render if the tracking CTA is disabled on the feature flag", () => {
      renderBanner({ ffCtaEnabled: false });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it.each([DeviceModelId.nanoSP, DeviceModelId.nanoX])(
      "should not render for %s before the cooldown elapses",
      deviceModelId => {
        renderBanner({
          devicesModelList: [deviceModelId],
          onboardingDate: daysAgoIso(1),
        });
        expect(screen.queryByText(copy.upgradeCta)).toBeNull();
      },
    );

    it.each([
      { deviceModelId: DeviceModelId.nanoSP, analyticsValue: "lnsp" as const },
      { deviceModelId: DeviceModelId.nanoX, analyticsValue: "lnx" as const },
    ])(
      "should render shared copy for $deviceModelId once its cooldown has elapsed",
      async ({ deviceModelId, analyticsValue }) => {
        const { user } = renderBanner({
          devicesModelList: [deviceModelId],
          onboardingDate: daysAgoIso(30),
        });

        expect(screen.getByText(copy.optedInTitle)).toBeVisible();
        expect(screen.getByText(copy.optedInDescription)).toBeVisible();
        await user.click(screen.getByText(copy.upgradeCta));

        expectUpgradeClickTracking(bannerPageName, {
          ...OPTED_IN_ANALYTICS_PROPS,
          deviceModel: analyticsValue,
        });
      },
    );

    it("should not render if the user's Nano model is outside the audience", () => {
      renderBanner({ audienceModels: { nanoS: false, nanoSP: true, nanoX: true } });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should not render if the user also owns a large-screen device", () => {
      renderBanner({ devicesModelList: [DeviceModelId.nanoS, DeviceModelId.stax] });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should not render when a longer-cooldown nano is still in cooldown", () => {
      renderBanner({
        devicesModelList: [DeviceModelId.nanoS, DeviceModelId.nanoX],
      });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should render the longest-cooldown nano once that cooldown has elapsed", async () => {
      const { user } = renderBanner({
        devicesModelList: [DeviceModelId.nanoS, DeviceModelId.nanoX],
        onboardingDate: daysAgoIso(30),
      });
      await user.click(screen.getByText(copy.upgradeCta));

      expectUpgradeClickTracking(bannerPageName, {
        ...OPTED_IN_ANALYTICS_PROPS,
        deviceModel: "lnx",
      });
    });

    it("should not render if the user has no devices", () => {
      renderBanner({ devicesModelList: [] });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should not render if the user (opted in) is targeted by a higher tier upsell campaign", () => {
      renderBanner({ targetedByHighTierUpsell: true });
      expect(screen.queryByText(copy.upgradeCta)).toBeNull();
    });

    it("should fire a banner page event when the banner is shown", () => {
      renderBanner({});

      expect(trackPage).toHaveBeenCalledWith(
        {
          category: bannerPageName,
          props: {
            name: bannerPageName,
            ...OPTED_IN_ANALYTICS_PROPS,
          },
        },
        { updateRoutes: true },
      );
    });

    it("should track click on the cta", async () => {
      const { user } = renderBanner({});
      await user.click(screen.getByText(copy.upgradeCta));

      expect(openURL).toHaveBeenCalledTimes(1);
      const openedUrl = new URL(String(jest.mocked(openURL).mock.calls[0][0]));
      expect(openedUrl.origin + openedUrl.pathname).toBe("https://example.com/optInCta");
      expect(openedUrl.searchParams.get("utm_content")).toBe(utmContent);
      expect(track).toHaveBeenCalledTimes(2);
      expectUpgradeClickTracking(bannerPageName, OPTED_IN_ANALYTICS_PROPS);
    });

    it("should render the signed-off LNS copy for opted-in nanoS users", () => {
      renderBanner({});

      expect(screen.getByText(copy.optedInNanoSTitle)).toBeVisible();
      expect(screen.getByText(copy.optedInNanoSDescription)).toBeVisible();
    });

    it("should render Lumen MediaBanner and track click when lwdWallet40 brazePlacement is on", async () => {
      const { user } = renderBanner({ brazePlacement: true });

      expect(screen.getByText(copy.optedInNanoSTitle)).toBeVisible();
      expect(screen.getByText(copy.optedInNanoSDescription)).toBeVisible();

      await user.click(screen.getByTestId("lns-upsell-media-banner"));

      expect(openURL).toHaveBeenCalledTimes(1);
      expectUpgradeClickTracking(bannerPageName, OPTED_IN_ANALYTICS_PROPS);
    });

    it("should render opted-out MediaBanner copy when lwdWallet40 brazePlacement is on", () => {
      renderBanner({ brazePlacement: true, isOptIn: false });

      expect(screen.getByText(copy.optedOutNanoSTitle)).toBeVisible();
      expect(screen.getByText(copy.optedOutNanoSDescription)).toBeVisible();
    });

    it("should render the banner for opted out users", async () => {
      const { user } = renderBanner({ isOptIn: false });
      await user.click(screen.getByText(copy.optedOutCta));

      expect(openURL).toHaveBeenCalledTimes(1);
      const openedUrl = new URL(String(jest.mocked(openURL).mock.calls[0][0]));
      expect(openedUrl.origin + openedUrl.pathname).toBe("https://example.com/optOutCta");
      expect(track).toHaveBeenCalledTimes(2);
      expectUpgradeClickTracking(bannerPageName, OPTED_OUT_ANALYTICS_PROPS);
    });

    it("should render for opted out users regardless of content cards state", async () => {
      const { user } = renderBanner({ isOptIn: false, targetedByHighTierUpsell: true });
      await user.click(screen.getByText(copy.optedOutCta));

      expect(openURL).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledTimes(2);
      expectUpgradeClickTracking(bannerPageName, OPTED_OUT_ANALYTICS_PROPS);
    });

    function renderBanner({
      ffEnabled = true,
      ffLocationEnabled = true,
      ffCtaEnabled = true,
      isOptIn = true,
      devicesModelList = [DeviceModelId.nanoS],
      onboardingDate = daysAgoIso(0),
      audienceModels = {},
      targetedByHighTierUpsell = false,
      brazePlacement = false,
    }: {
      ffEnabled?: boolean;
      ffLocationEnabled?: boolean;
      ffCtaEnabled?: boolean;
      isOptIn?: boolean;
      devicesModelList?: DeviceModelId[];
      onboardingDate?: string;
      audienceModels?: Partial<{ nanoS: boolean; nanoSP: boolean; nanoX: boolean }>;
      targetedByHighTierUpsell?: boolean;
      brazePlacement?: boolean;
    }) {
      const defaultParams = FEATURE_FLAGS_DEFAULTS.largeScreenUpsell.params;

      if (!defaultParams) {
        throw new Error("Expected large-screen upsell default params");
      }

      const placement = BANNER_PLACEMENT_BY_LOCATION[location];

      return render(<LNSUpsellBanner location={location} />, {
        initialState: {
          ...withFlagOverrides({
            largeScreenUpsell: {
              enabled: ffEnabled,
              params: {
                ...defaultParams,
                audience: {
                  models: {
                    ...defaultParams.audience.models,
                    ...audienceModels,
                  },
                },
                banners: {
                  ...defaultParams.banners,
                  [placement]: ffLocationEnabled,
                },
                opted_in: {
                  ...defaultParams.opted_in,
                  enabled: ffCtaEnabled,
                  link: "https://example.com/optInCta",
                },
                opted_out: {
                  ...defaultParams.opted_out,
                  enabled: ffCtaEnabled,
                  link: "https://example.com/optOutCta",
                },
              },
            },
            lwdWallet40: { enabled: true, params: { brazePlacement } },
          }),
          settings: {
            devicesModelList,
            anonymousUserNotifications: {},
          },
          settingsPrivacy: {
            ...settingsPrivacyInitialState,
            analytics: true,
            personalizedRecommendations: isOptIn,
          },
          postOnboarding: {
            onboardingDate,
          },
          dynamicContent: {
            desktopCards: [
              { extras: { campaign: targetedByHighTierUpsell && "LNS_UPSELL_HIGH_TIER" } },
            ],
          },
        },
      });
    }
  });

  it("should render portfolio banner for opted-in users when homepage placement is enabled", async () => {
    const defaultParams = FEATURE_FLAGS_DEFAULTS.largeScreenUpsell.params;

    if (!defaultParams) {
      throw new Error("Expected large-screen upsell default params");
    }

    const { user } = render(<LNSUpsellBanner location="portfolio" />, {
      initialState: {
        ...withFlagOverrides({
          largeScreenUpsell: {
            enabled: true,
            params: {
              ...defaultParams,
              banners: {
                ...defaultParams.banners,
                homepage: true,
              },
              opted_in: {
                ...defaultParams.opted_in,
                enabled: true,
                link: "https://example.com/optInCta",
              },
            },
          },
        }),
        settings: {
          devicesModelList: [DeviceModelId.nanoS],
          anonymousUserNotifications: {},
        },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
        },
        postOnboarding: {
          onboardingDate: daysAgoIso(0),
        },
        dynamicContent: {
          desktopCards: [],
        },
      },
    });

    await user.click(screen.getByTestId("lns-upsell-media-banner"));
    const openedUrl = new URL(String(jest.mocked(openURL).mock.calls[0][0]));
    expect(openedUrl.origin + openedUrl.pathname).toBe("https://example.com/optInCta");
    expect(openedUrl.searchParams.get("utm_content")).toBe(
      LARGE_SCREEN_UPSELL_UTM.content.portfolio_banner,
    );
  });
});
