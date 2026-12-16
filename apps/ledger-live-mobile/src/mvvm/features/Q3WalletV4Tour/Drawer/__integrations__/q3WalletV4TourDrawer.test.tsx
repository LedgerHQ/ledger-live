import { track } from "@shared/analytics";
import React from "react";
import { Button } from "react-native";
import { fireEvent, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import { useQ3WalletV4TourDrawerViewModel } from "../hooks/useQ3WalletV4TourDrawerViewModel";
import { Q3WalletV4TourDrawer } from "../index";

const SLIDES = [
  {
    title: i18n.t("q3WalletV4Tour.intro.title"),
    subtitle: i18n.t("q3WalletV4Tour.intro.subTitle"),
  },
  {
    title: i18n.t("q3WalletV4Tour.contact.title"),
    subtitle: i18n.t("q3WalletV4Tour.contact.subTitle"),
  },
  {
    title: i18n.t("q3WalletV4Tour.pay.title"),
    subtitle: i18n.t("q3WalletV4Tour.pay.subTitle"),
  },
  {
    title: i18n.t("q3WalletV4Tour.yield.title"),
    subtitle: i18n.t("q3WalletV4Tour.yield.subTitle"),
  },
] as const;

type Q3Variant = "q3_a" | "q3_b" | "q3_b2";

const TestComponent = () => {
  const { handleOpenDrawer, dismissDrawer, ...drawer } = useQ3WalletV4TourDrawerViewModel();

  return (
    <>
      <Button onPress={handleOpenDrawer} title="Open Drawer" />
      <Button onPress={dismissDrawer} title="Dismiss Drawer" />
      <Q3WalletV4TourDrawer dismissDrawer={dismissDrawer} {...drawer} />
    </>
  );
};

describe("Q3WalletV4TourDrawer integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  function renderTestComponent({
    hasSeenTour = false,
    variant = "q3_a",
  }: { hasSeenTour?: boolean; variant?: Q3Variant } = {}) {
    const rendered = render(<TestComponent />, {
      overrideInitialState: withFlagOverrides(
        { releaseTour: { enabled: true, params: { variant } } },
        state => ({
          ...state,
          settings: {
            ...state.settings,
            hasSeenQ3WalletV4Tour: hasSeenTour,
          },
        }),
      ),
    });

    const resizeScreenWidth = () => {
      const slidesContainer = screen.getByTestId("q3-wallet-v4-tour-slides-container");
      fireEvent(slidesContainer, "layout", {
        nativeEvent: { layout: { width: 375, height: 800 } },
      });
    };

    return {
      ...rendered,
      resizeScreenWidth,
    };
  }

  it("should open the drawer and show the first slide", async () => {
    const { user, resizeScreenWidth } = renderTestComponent({
      hasSeenTour: false,
    });

    await user.press(screen.getByText("Open Drawer"));

    resizeScreenWidth();

    await waitFor(() => expect(screen.getByText(SLIDES[0].title)).toBeOnTheScreen());

    await user.press(screen.getByRole("button", { name: i18n.t("q3WalletV4Tour.cta.start") }));
  });

  it("should track Next with the Q3 variant", async () => {
    const { user, resizeScreenWidth } = renderTestComponent({ variant: "q3_b2" });

    await user.press(screen.getByText("Open Drawer"));
    resizeScreenWidth();
    await waitFor(() => expect(screen.getByText(SLIDES[0].title)).toBeOnTheScreen());

    await user.press(screen.getByRole("button", { name: i18n.t("q3WalletV4Tour.cta.start") }));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "continue",
      page: "Q3 Tour",
      contentId: "q3-tour",
      step: 1,
      stepName: SLIDES[0].title,
      totalSteps: 4,
      variant: "q3_b2",
      ctaPosition: "primary",
    });
  });

  it("should not show the drawer again after the tour is completed", async () => {
    const { user, resizeScreenWidth } = renderTestComponent({
      hasSeenTour: false,
    });

    await user.press(screen.getByText("Open Drawer"));

    resizeScreenWidth();

    const firstSlideTitle = await screen.findByText(SLIDES[0].title);
    await user.press(screen.getByRole("button", { name: i18n.t("q3WalletV4Tour.cta.done") }));

    expect(firstSlideTitle).not.toBeOnTheScreen();

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "continue",
      page: "Q3 Tour",
      contentId: "q3-tour",
      step: 1,
      stepName: SLIDES[0].title,
      totalSteps: 4,
      variant: "q3_a",
      ctaPosition: "primary",
    });
    expect(track).toHaveBeenCalledWith("tour_completed", {
      page: "Q3 Tour",
      contentId: "q3-tour",
      step: 1,
      stepName: SLIDES[0].title,
      totalSteps: 4,
      variant: "q3_a",
    });

    await user.press(screen.getByText("Open Drawer"));
    expect(screen.queryByText(SLIDES[0].title)).not.toBeOnTheScreen();
  });

  it("should track close and skip drawer_dismissed when the header close is pressed", async () => {
    const { user, resizeScreenWidth } = renderTestComponent();

    await user.press(screen.getByText("Open Drawer"));
    resizeScreenWidth();
    await waitFor(() => expect(screen.getByText(SLIDES[0].title)).toBeOnTheScreen());

    await user.press(screen.getByTestId("bottom-sheet-header-close-button"));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "close",
      page: "Q3 Tour",
      contentId: "q3-tour",
      step: 1,
      stepName: SLIDES[0].title,
      totalSteps: 4,
      variant: "q3_a",
    });
    expect(track).not.toHaveBeenCalledWith(
      "drawer_dismissed",
      expect.objectContaining({ page: "Q3 Tour" }),
    );
  });

  it("should track drawer_dismissed when the sheet is dismissed", async () => {
    const { user, resizeScreenWidth } = renderTestComponent();

    await user.press(screen.getByText("Open Drawer"));
    resizeScreenWidth();
    await waitFor(() => expect(screen.getByText(SLIDES[0].title)).toBeOnTheScreen());

    await user.press(screen.getByText("Dismiss Drawer"));

    expect(track).toHaveBeenCalledWith("drawer_dismissed", {
      drawer: "Q3 Tour",
      page: "Q3 Tour",
      contentId: "q3-tour",
      step: 1,
      stepName: SLIDES[0].title,
      totalSteps: 4,
      variant: "q3_a",
    });
    expect(track).not.toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "close", page: "Q3 Tour" }),
    );
  });

  it("should not open the drawer when the user has already seen the tour", async () => {
    const { user } = renderTestComponent({ hasSeenTour: true });

    await user.press(screen.getByText("Open Drawer"));

    SLIDES.forEach(slide => {
      expect(screen.queryByText(slide.title)).not.toBeOnTheScreen();
      expect(screen.queryByText(slide.subtitle)).not.toBeOnTheScreen();
    });
  });

  it.each(["q3_a", "q3_b", "q3_b2"] as const)(
    "should open the %s tour on the intro slide",
    async variant => {
      const { user, resizeScreenWidth } = renderTestComponent({ variant });

      await user.press(screen.getByText("Open Drawer"));
      resizeScreenWidth();

      await waitFor(() => expect(screen.getByText(SLIDES[0].title)).toBeOnTheScreen());
      expect(screen.getByText(SLIDES[0].subtitle)).toBeOnTheScreen();
    },
  );
});
