import React from "react";
import { fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import { Q3TourDialog } from "../Drawer/Q3TourDialog";
import { useQ3TourDrawerViewModel } from "../Drawer/hooks/useQ3TourDrawerViewModel";
import { t } from "~/renderer/i18n/init";

function TestHarness() {
  const {
    tour,
    isDialogOpen,
    handleOpenDialog,
    closeDrawer,
    dismissDrawer,
    completeDrawer,
    onSlideChange,
    onContinueClick,
  } = useQ3TourDrawerViewModel();

  return (
    <>
      <button onClick={handleOpenDialog}>Open Q3 tour</button>
      <Q3TourDialog
        tour={tour}
        isOpen={isDialogOpen}
        onHeaderClose={closeDrawer}
        onDismiss={dismissDrawer}
        onContinueClick={onContinueClick}
        onComplete={completeDrawer}
        onSlideChange={onSlideChange}
      />
    </>
  );
}

const getTourEnabledState = (variant: "q3_a" | "q3_b" | "q3_b2" = "q3_a") => ({
  ...withFlagOverrides({
    releaseTour: {
      enabled: true,
      params: { variant },
    },
  }),
  settings: {
    hasSeenQ3Tour: false,
  },
});

const startSlideTransition = (title: string) => {
  const event = new Event("animationstart", { bubbles: true });
  Object.defineProperty(event, "animationName", { value: "slide-out-to-left" });
  fireEvent(screen.getByText(title), event);
};

const copy = {
  introTitle: t("q3Tour.slides.intro.title"),
  start: t("q3Tour.cta.start"),
  next: t("q3Tour.cta.next"),
  done: t("q3Tour.cta.done"),
  contactTitle: t("q3Tour.slides.contact.title"),
  payTitle: t("q3Tour.slides.pay.title"),
  payDescription: t("q3Tour.slides.pay.description"),
  yieldTitle: t("q3Tour.slides.yield.title"),
  contactNoPayTitle: t("q3Tour.slides.contactNoPay.title"),
  contactNoPayDescription: t("q3Tour.slides.contactNoPay.description"),
  payNoCardTitle: t("q3Tour.slides.payNoCard.title"),
  payNoCardDescription: t("q3Tour.slides.payNoCard.description"),
};

describe("Q3Tour Drawer", () => {
  it("should show Contacts and Pay with card in q3_a", async () => {
    const { user, store } = render(<TestHarness />, { initialState: getTourEnabledState() });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open Q3 tour" }));
    expect(screen.getByText(copy.introTitle)).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.start }));
    startSlideTransition(copy.introTitle);
    expect(screen.getByText(copy.contactTitle)).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.next }));
    startSlideTransition(copy.contactTitle);
    expect(screen.getByText(copy.payTitle)).toBeVisible();
    expect(screen.getByText(copy.payDescription)).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.next }));
    startSlideTransition(copy.payTitle);
    expect(screen.getByText(copy.yieldTitle)).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.done }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(store.getState().settings.hasSeenQ3Tour).toBe(true);
  });

  it("should show Contacts B and omit Pay in q3_b", async () => {
    const { user } = render(<TestHarness />, { initialState: getTourEnabledState("q3_b") });

    await user.click(screen.getByRole("button", { name: "Open Q3 tour" }));
    await user.click(screen.getByRole("button", { name: copy.start }));
    startSlideTransition(copy.introTitle);

    expect(screen.getByText(copy.contactNoPayTitle)).toBeVisible();
    expect(screen.getByText(copy.contactNoPayDescription)).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.next }));
    startSlideTransition(copy.contactNoPayTitle);

    expect(screen.getByText(copy.yieldTitle)).toBeVisible();
    expect(screen.queryByText(copy.payTitle)).not.toBeInTheDocument();
  });

  it("should show Pay without card in q3_b2", async () => {
    const { user } = render(<TestHarness />, { initialState: getTourEnabledState("q3_b2") });

    await user.click(screen.getByRole("button", { name: "Open Q3 tour" }));
    await user.click(screen.getByRole("button", { name: copy.start }));
    startSlideTransition(copy.introTitle);
    await user.click(screen.getByRole("button", { name: copy.next }));
    startSlideTransition(copy.contactTitle);

    expect(screen.getByText(copy.payNoCardTitle)).toBeVisible();
    expect(screen.getByText(copy.payNoCardDescription)).toBeVisible();
    expect(screen.queryByText(copy.payDescription)).not.toBeInTheDocument();
  });

  it("should dismiss the Q3 tour with Escape and mark it as seen", async () => {
    const { user, store } = render(<TestHarness />, { initialState: getTourEnabledState() });

    await user.click(screen.getByRole("button", { name: "Open Q3 tour" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(store.getState().settings.hasSeenQ3Tour).toBe(true);
  });

  it("should not open when releaseTour is disabled", async () => {
    const { user } = render(<TestHarness />, {
      initialState: {
        ...withFlagOverrides({
          releaseTour: {
            enabled: false,
            params: { variant: "q3_a" },
          },
        }),
        settings: { hasSeenQ3Tour: false },
      },
    });

    await user.click(screen.getByRole("button", { name: "Open Q3 tour" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
