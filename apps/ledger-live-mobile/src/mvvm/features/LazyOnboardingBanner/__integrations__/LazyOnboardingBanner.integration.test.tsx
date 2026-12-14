import { trackPage, track } from "@shared/analytics";
import React from "react";
import { Linking } from "react-native";
import { resetLazyOnboardingBannerSession } from "@features/flow-lazy-onboarding-banner/testing";
import { DeviceModelId } from "@ledgerhq/devices";
import { fireEvent, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import type { State } from "~/reducers/types";
import {
  LAZY_ONBOARDING_BANNER_BUTTON,
  LAZY_ONBOARDING_BANNER_PAGE,
  LAZY_ONBOARDING_BANNER_PAGE_NAME,
  LAZY_ONBOARDING_FEATURE_INTRO_PAGE,
  LAZY_ONBOARDING_FEATURE_INTRO_PAGE_NAME,
  LAZY_ONBOARDING_SOURCE_FLOW,
} from "../analyticsConstants";
import {
  __resetLazyOnboardingTourControllerForTests,
  LazyOnboardingTourPortfolioMount,
} from "../index";
import { LazyOnboardingBanner } from "../components/LazyOnboardingBanner";
import { LAZY_ONBOARDING_TOUR_PAGE } from "../components/LazyOnboardingTour/const";

type RenderOptions = Readonly<{
  enabled?: boolean;
  mode?: "shop_direct" | "feature_intro";
  stateTransform?: (state: State) => State;
  withTourMount?: boolean;
}>;

const SHOP_LINK = "https://shop.ledger.com/?product=flex";

const SLIDE_TITLES = [
  i18n.t("lazyOnboardingTour.slides.whoControls.title"),
  i18n.t("lazyOnboardingTour.slides.takeBackControl.title"),
  i18n.t("lazyOnboardingTour.slides.nothingMoves.title"),
  i18n.t("lazyOnboardingTour.slides.startToday.title"),
];

const BANNER_TITLE = i18n.t("lazyOnboardingBanner.title");

function withEligibleLazyOnboardingState(state: State): State {
  return {
    ...state,
    settings: {
      ...state.settings,
      hasCompletedOnboarding: true,
      readOnlyModeEnabled: true,
      onboardingHasDevice: false,
      isReborn: true,
      seenDevices: [],
      lastConnectedDevice: null,
    },
  };
}

function renderBanner({
  enabled = true,
  mode = "shop_direct",
  stateTransform,
  withTourMount = false,
}: RenderOptions = {}) {
  return render(
    <>
      <LazyOnboardingBanner />
      {withTourMount ? <LazyOnboardingTourPortfolioMount /> : null}
    </>,
    {
      overrideInitialState: withFlagOverrides(
        {
          lazyOnboardingBanner: {
            enabled,
            params: { mode, link: SHOP_LINK },
          },
        },
        state =>
          stateTransform?.(withEligibleLazyOnboardingState(state)) ??
          withEligibleLazyOnboardingState(state),
      ),
    },
  );
}

function resizeTourSlidesContainer() {
  const slidesContainer = screen.getByTestId("lazy-onboarding-tour-slides-container");
  fireEvent(slidesContainer, "layout", {
    nativeEvent: { layout: { width: 375, height: 800 } },
  });
}

async function openTourFromBanner(user: Awaited<ReturnType<typeof renderBanner>>["user"]) {
  await user.press(screen.getByTestId("lazy-onboarding-banner"));
  await waitFor(() => {
    expect(screen.getByTestId("lazy-onboarding-tour-slides-container")).toBeTruthy();
  });
  resizeTourSlidesContainer();
  expect(await screen.findByText(SLIDE_TITLES[0])).toBeVisible();
}

const lazyOnboardingBannerAnalyticsProps = {
  hasConnectedDevice: false as const,
  deviceModel: "none" as const,
  personalRecoOptIn: false,
  offerType: "none" as const,
  platform: "lwm" as const,
};

describe("LazyOnboardingBanner", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetLazyOnboardingBannerSession();
    __resetLazyOnboardingTourControllerForTests();
  });

  it("should open the shop with attribution in shop_direct mode", async () => {
    const { user } = renderBanner({ mode: "shop_direct" });

    expect(screen.getByText(BANNER_TITLE)).toBeVisible();
    expect(screen.getByText(i18n.t("lazyOnboardingBanner.description"))).toBeVisible();

    expect(trackPage).toHaveBeenCalledWith({
      category: LAZY_ONBOARDING_BANNER_PAGE,
      props: {
        name: LAZY_ONBOARDING_BANNER_PAGE_NAME,
        ...lazyOnboardingBannerAnalyticsProps,
        abLazyBannerFlow: "shop direct",
      },
    });

    await user.press(screen.getByTestId("lazy-onboarding-banner"));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: LAZY_ONBOARDING_BANNER_BUTTON,
      page: LAZY_ONBOARDING_BANNER_PAGE,
      ...lazyOnboardingBannerAnalyticsProps,
      abLazyBannerFlow: "shop direct",
    });
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    const openedUrl = new URL(jest.mocked(Linking.openURL).mock.calls[0][0]);
    expect(openedUrl.searchParams.get("product")).toBe("flex");
    expect(openedUrl.searchParams.get("utm_source")).toBe("ledger_wallet_mobile");
    expect(openedUrl.searchParams.get("utm_medium")).toBe("ledger_live");
    expect(openedUrl.searchParams.get("utm_campaign")).toBe("upsell_large_screen");
    expect(openedUrl.searchParams.get("utm_content")).toBe("lazy_onboarding_banner");
  });

  it("should track dismiss when the banner close button is pressed", async () => {
    const { user } = renderBanner();

    await user.press(screen.getByTestId("media-banner-close-button"));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Dismiss",
      page: "Wallet",
      banner: "Lazy onboarding banner",
    });
    expect(screen.queryByText(BANNER_TITLE)).toBeNull();
  });

  it("should open the tour instead of the shop in feature_intro mode", async () => {
    const { user } = renderBanner({ mode: "feature_intro", withTourMount: true });

    expect(trackPage).toHaveBeenCalledWith({
      category: LAZY_ONBOARDING_BANNER_PAGE,
      props: {
        name: LAZY_ONBOARDING_BANNER_PAGE_NAME,
        ...lazyOnboardingBannerAnalyticsProps,
        abLazyBannerFlow: "feature intro",
      },
    });

    await openTourFromBanner(user);

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: LAZY_ONBOARDING_BANNER_BUTTON,
      page: LAZY_ONBOARDING_BANNER_PAGE,
      ...lazyOnboardingBannerAnalyticsProps,
      abLazyBannerFlow: "feature intro",
    });
    expect(trackPage).toHaveBeenCalledWith({
      category: LAZY_ONBOARDING_FEATURE_INTRO_PAGE,
      props: {
        name: LAZY_ONBOARDING_FEATURE_INTRO_PAGE_NAME,
        sourceFlow: LAZY_ONBOARDING_SOURCE_FLOW,
        ...lazyOnboardingBannerAnalyticsProps,
        abLazyBannerFlow: "feature intro",
      },
    });
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it("should remain hidden for the rest of the session after it is closed", async () => {
    const firstRender = renderBanner();

    await firstRender.user.press(screen.getByTestId("media-banner-close-button"));
    expect(screen.queryByText(BANNER_TITLE)).toBeNull();

    firstRender.unmount();
    renderBanner();

    expect(screen.queryByText(BANNER_TITLE)).toBeNull();
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it("should not render when the feature is disabled", () => {
    renderBanner({ enabled: false });

    expect(screen.queryByText(BANNER_TITLE)).toBeNull();
  });

  it("should stop rendering after a device has been connected", () => {
    renderBanner({
      stateTransform: state => ({
        ...state,
        settings: {
          ...state.settings,
          lastConnectedDevice: {
            deviceId: "device-id",
            deviceName: "Ledger Flex",
            modelId: DeviceModelId.europa,
            wired: false,
          },
        },
      }),
    });

    expect(screen.queryByText(BANNER_TITLE)).toBeNull();
  });

  it("should stay hidden when a previously connected model is no longer recognized", () => {
    renderBanner({
      stateTransform: state => ({
        ...state,
        settings: {
          ...state.settings,
          lastConnectedDevice: {
            deviceId: "device-id",
            deviceName: "Legacy Ledger",
            modelId: "legacy-model" as DeviceModelId,
            wired: false,
          },
        },
      }),
    });

    expect(screen.queryByText(BANNER_TITLE)).toBeNull();
  });
});

describe("LazyOnboardingTour", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetLazyOnboardingBannerSession();
    __resetLazyOnboardingTourControllerForTests();
  });

  it("should open the shop from Buy on the first slide", async () => {
    const { user } = renderBanner({ mode: "feature_intro", withTourMount: true });
    await openTourFromBanner(user);

    await user.press(screen.getByTestId("lazy-onboarding-tour-secondary-button"));

    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    const openedUrl = new URL(jest.mocked(Linking.openURL).mock.calls[0][0]);
    expect(openedUrl.searchParams.get("utm_content")).toBe("lazy_onboarding_banner");
    expect(screen.getByText(SLIDE_TITLES[0])).toBeVisible();
  });

  it("should dismiss the tour when the close button is pressed", async () => {
    const { user } = renderBanner({ mode: "feature_intro", withTourMount: true });
    await openTourFromBanner(user);

    await user.press(screen.getByTestId("lazy-onboarding-tour-close-button"));
    expect(screen.queryByText(SLIDE_TITLES[0])).toBeNull();
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "Close",
        page: LAZY_ONBOARDING_TOUR_PAGE,
        card: 1,
      }),
    );
    expect(track).not.toHaveBeenCalledWith("modal_dismissed", expect.anything());
  });

  it("should track continue when the primary button is pressed", async () => {
    const { user } = renderBanner({ mode: "feature_intro", withTourMount: true });
    await openTourFromBanner(user);

    await user.press(screen.getByTestId("lazy-onboarding-tour-primary-button"));

    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "Continue",
        page: LAZY_ONBOARDING_TOUR_PAGE,
        card: 1,
        abLazyBannerFlow: "feature intro",
        platform: "lwm",
      }),
    );
  });
});
