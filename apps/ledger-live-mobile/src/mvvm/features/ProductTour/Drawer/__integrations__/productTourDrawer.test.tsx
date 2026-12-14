import { track } from "@shared/analytics";
import React from "react";
import { Button } from "react-native";
import { fireEvent, render, screen, waitFor } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import { productTourCompletedSelector } from "~/reducers/settings";
import { ProductTourControlsProvider } from "../../context/ProductTourControlsContext";
import { useProductTourDrawer, ProductTourDrawer } from "../index";
import {
  PAGE_TRACKING_PRODUCT_TOUR,
  PRODUCT_TOUR_LAST_SLIDE_INDEX,
  PRODUCT_TOUR_SLIDES,
} from "../const";
import type { ProductTourPrimaryAction } from "../const";

const FIRST_SLIDE_TITLE = i18n.t("productTour.fund.title");
const FIRST_SLIDE_SUBTITLE = i18n.t("productTour.fund.subTitle");
const FIRST_SLIDE_CTA = i18n.t("productTour.fund.cta");

const PRIMARY_ACTIONS_THAT_CLOSE_DRAWER = ["stake", "card", "swap", "portfolio"] as const;

type TestComponentProps = {
  readonly onPrimaryActionOverride?: (action: ProductTourPrimaryAction) => void;
};

const TestComponent = ({ onPrimaryActionOverride }: TestComponentProps) => {
  const {
    isDrawerOpen,
    openProductTour,
    closeProductTour,
    onCloseButtonPress,
    onSlideChange,
    onPrimaryAction,
    completeProductTour,
  } = useProductTourDrawer();

  const resolvedPrimaryAction = onPrimaryActionOverride ?? onPrimaryAction;

  return (
    <>
      <Button onPress={openProductTour} title="Open Drawer" />
      <Button
        onPress={() => onSlideChange(PRODUCT_TOUR_LAST_SLIDE_INDEX)}
        title="Simulate last slide"
      />
      <Button onPress={closeProductTour} title="Dismiss Drawer" />
      {PRIMARY_ACTIONS_THAT_CLOSE_DRAWER.map(action => (
        <Button
          key={action}
          onPress={() => resolvedPrimaryAction(action)}
          title={`Primary: ${action}`}
        />
      ))}
      <ProductTourControlsProvider
        value={{
          openProductTour,
          closeProductTour,
          onCloseButtonPress,
          onSlideChange,
          isDrawerOpen,
          onPrimaryAction: resolvedPrimaryAction,
          completeProductTour,
        }}
      >
        <ProductTourDrawer />
      </ProductTourControlsProvider>
    </>
  );
};

describe("ProductTourDrawer integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function renderTestComponent(
    {
      productTourCompleted,
      featureFlagEnabled,
      onPrimaryActionOverride,
    }: {
      productTourCompleted?: boolean;
      featureFlagEnabled?: boolean;
      onPrimaryActionOverride?: (action: ProductTourPrimaryAction) => void;
    } = {
      productTourCompleted: false,
      featureFlagEnabled: true,
    },
  ) {
    const rendered = render(<TestComponent onPrimaryActionOverride={onPrimaryActionOverride} />, {
      overrideInitialState: state => ({
        ...state,
        settings: {
          ...state.settings,
          productTourCompleted: productTourCompleted ?? false,
        },
        featureFlags: {
          ...state.featureFlags,
          overrides: { lwmProductTour: { enabled: featureFlagEnabled ?? true } },
        },
      }),
    });

    // Run this to make sure Slides is rendered as it requires its container's width > 0.
    // Must be called after awaiting a user interaction so that act() flushes the bottom
    // sheet portal timers and makes the Slides container queryable.
    const resizeScreenWidth = () => {
      const slidesContainer = screen.getByTestId("product-tour-slides-container");
      fireEvent(slidesContainer, "layout", {
        nativeEvent: { layout: { width: 375, height: 800 } },
      });
    };

    return {
      ...rendered,
      resizeScreenWidth,
    };
  }

  async function openTourOnFirstSlide(props?: Parameters<typeof renderTestComponent>[0]) {
    const rendered = renderTestComponent(props);
    await rendered.user.press(screen.getByText("Open Drawer"));
    rendered.resizeScreenWidth();
    await screen.findByText(FIRST_SLIDE_TITLE);
    return rendered;
  }

  it("should open and display the first slide when openProductTour is triggered and the tour is not completed", async () => {
    await openTourOnFirstSlide({ productTourCompleted: false, featureFlagEnabled: true });

    await waitFor(() => expect(screen.getByText(FIRST_SLIDE_TITLE)).toBeVisible());
    expect(screen.getByText(FIRST_SLIDE_SUBTITLE)).toBeVisible();
  });

  it("should not open the drawer when product tour is already completed", async () => {
    const { user } = renderTestComponent({ productTourCompleted: true, featureFlagEnabled: true });

    await user.press(screen.getByText("Open Drawer"));

    expect(screen.queryByText(FIRST_SLIDE_TITLE)).not.toBeVisible();
    expect(screen.queryByText(FIRST_SLIDE_SUBTITLE)).not.toBeVisible();
  });

  it("should not open the drawer when the feature flag is disabled", async () => {
    const { user } = renderTestComponent({
      productTourCompleted: false,
      featureFlagEnabled: false,
    });

    await user.press(screen.getByText("Open Drawer"));

    expect(screen.queryByText(FIRST_SLIDE_TITLE)).not.toBeVisible();
    expect(screen.queryByText(FIRST_SLIDE_SUBTITLE)).not.toBeVisible();
  });

  it("should not mark tour completed on close-button dismiss and allow reopen", async () => {
    const { user, store, resizeScreenWidth } = await openTourOnFirstSlide({
      productTourCompleted: false,
      featureFlagEnabled: true,
    });

    expect(productTourCompletedSelector(store.getState())).toBe(false);

    await user.press(screen.getByTestId("product-tour-close-button"));

    await waitFor(() => {
      expect(screen.queryByText(FIRST_SLIDE_TITLE)).not.toBeVisible();
    });
    expect(productTourCompletedSelector(store.getState())).toBe(false);

    await user.press(screen.getByText("Open Drawer"));
    resizeScreenWidth();

    await waitFor(() => expect(screen.getByText(FIRST_SLIDE_TITLE)).toBeVisible());
    expect(productTourCompletedSelector(store.getState())).toBe(false);
  });

  it("should mark tour completed but keep drawer open when reaching the last slide", async () => {
    const { user, store } = await openTourOnFirstSlide();

    expect(productTourCompletedSelector(store.getState())).toBe(false);

    await user.press(screen.getByText("Simulate last slide"));

    expect(productTourCompletedSelector(store.getState())).toBe(true);
    expect(screen.getByText(FIRST_SLIDE_TITLE)).toBeVisible();
  });

  describe("footer buttons on the first slide", () => {
    it("should call onPrimaryAction with the slide's action when the primary CTA is pressed", async () => {
      const onPrimaryActionOverride = jest.fn();
      const { user } = await openTourOnFirstSlide({ onPrimaryActionOverride });

      const expectedAction = PRODUCT_TOUR_SLIDES[0].primaryAction;
      await user.press(screen.getByRole("button", { name: FIRST_SLIDE_CTA }));

      expect(onPrimaryActionOverride).toHaveBeenCalledTimes(1);
      expect(onPrimaryActionOverride).toHaveBeenCalledWith(expectedAction);
    });

    it("should track button_clicked when the primary CTA is pressed", async () => {
      const { user } = await openTourOnFirstSlide({ onPrimaryActionOverride: jest.fn() });

      await user.press(screen.getByRole("button", { name: FIRST_SLIDE_CTA }));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "CTA click",
        page: PAGE_TRACKING_PRODUCT_TOUR,
        card: 1,
        action: PRODUCT_TOUR_SLIDES[0].primaryAction,
      });
    });

    it("should track button_clicked when the Continue button is pressed", async () => {
      const { user } = await openTourOnFirstSlide();

      await user.press(screen.getByRole("button", { name: i18n.t("common.continue") }));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Continue",
        page: PAGE_TRACKING_PRODUCT_TOUR,
        card: 1,
      });
    });
  });

  describe("primary CTA navigation", () => {
    it.each(PRIMARY_ACTIONS_THAT_CLOSE_DRAWER)(
      "should close the drawer when onPrimaryAction is invoked with %s",
      async action => {
        const { user } = await openTourOnFirstSlide();

        await user.press(screen.getByText(`Primary: ${action}`));

        await waitFor(() => {
          expect(screen.queryByText(FIRST_SLIDE_TITLE)).not.toBeVisible();
        });
      },
    );
  });

  describe("modal_dismissed tracking", () => {
    it("should track modal_dismissed when dismissed via swipe or backdrop", async () => {
      const { user } = await openTourOnFirstSlide();

      await user.press(screen.getByText("Dismiss Drawer"));

      expect(track).toHaveBeenCalledWith("modal_dismissed", {
        page: PAGE_TRACKING_PRODUCT_TOUR,
        card: 1,
      });
    });

    it("should not track modal_dismissed when closeProductTour runs after the close button", async () => {
      const { user } = await openTourOnFirstSlide();

      await user.press(screen.getByTestId("product-tour-close-button"));

      await waitFor(() => {
        expect(screen.queryByText(FIRST_SLIDE_TITLE)).not.toBeVisible();
      });

      expect(track).not.toHaveBeenCalledWith(
        "modal_dismissed",
        expect.objectContaining({ page: PAGE_TRACKING_PRODUCT_TOUR }),
      );
    });

    it("should not track modal_dismissed when closeProductTour runs after a CTA action", async () => {
      const { user } = await openTourOnFirstSlide();

      await user.press(screen.getByText("Primary: stake"));

      await waitFor(() => {
        expect(screen.queryByText(FIRST_SLIDE_TITLE)).not.toBeVisible();
      });

      expect(track).not.toHaveBeenCalledWith(
        "modal_dismissed",
        expect.objectContaining({ page: PAGE_TRACKING_PRODUCT_TOUR }),
      );
    });
  });
});
