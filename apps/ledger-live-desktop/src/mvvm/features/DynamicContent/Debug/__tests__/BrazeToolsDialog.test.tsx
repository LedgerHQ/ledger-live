import React from "react";
import { render, screen } from "tests/testSetup";
import { notificationsContentCardSelector } from "~/renderer/reducers/dynamicContent";
import BrazeToolsDialog from "..";

jest.mock("LLD/features/DynamicContent/components/BrazeProvider", () => ({
  useBraze: () => ({
    lastFetchedCards: null,
    eligibilityEvaluations: [],
    eligibilityContext: { hasFunds: false, isOnboarded: true, hasStax: false },
    injectDebugContentCard: () => {},
    prepareForIdentityTransition: () => {},
    refreshContentCards: () => Promise.resolve(),
  }),
}));

describe("BrazeToolsDialog", () => {
  it("opens on the Inspect tab and closes from its header", async () => {
    const onClose = jest.fn();
    const { user } = render(<BrazeToolsDialog isOpen onClose={onClose} />);
    expect(screen.getByText("Local eligibility")).toBeVisible();

    await user.click(screen.getByRole("button", { name: /close/i }));

    expect(onClose).toHaveBeenCalled();
  });

  it("keeps the edited card draft when switching between the tabs", async () => {
    const { user } = render(<BrazeToolsDialog isOpen onClose={jest.fn()} />);
    await user.click(screen.getByRole("radio", { name: "Notification card" }));
    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "My draft");

    await user.click(screen.getByRole("radio", { name: "Inspect" }));
    await user.click(screen.getByRole("radio", { name: "Action card" }));

    expect(screen.getByLabelText("Title")).toHaveValue("My draft");
  });

  it("adds a local notification card from the form, then dismisses the local cards", async () => {
    const { user, store } = render(<BrazeToolsDialog isOpen onClose={jest.fn()} />);
    await user.click(screen.getByRole("radio", { name: "Notification card" }));

    await user.click(screen.getByRole("button", { name: /^Add Notification card/ }));

    expect(notificationsContentCardSelector(store.getState())).toEqual([
      expect.objectContaining({ title: "Dummy Title", cta: "Dummy CTA", isMock: true }),
    ]);

    await user.click(screen.getByRole("button", { name: "Dismiss all cards" }));

    expect(notificationsContentCardSelector(store.getState())).toEqual([]);
  });
});
