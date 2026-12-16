import React from "react";
import { render, screen } from "tests/testSetup";
import { notificationsContentCardSelector } from "~/renderer/reducers/dynamicContent";
import BrazeToolsDialog from "..";
import { t } from "~/renderer/i18n/init";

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

const modalCopy = (key: string, options?: Record<string, unknown>) =>
  t(`settings.developer.brazeTools.modal.${key}`, options);
const copy = {
  snapshot: modalCopy("inspect.snapshot"),
  notificationTab: modalCopy("tabs.notification"),
  actionTab: modalCopy("tabs.action"),
  inspectTab: modalCopy("tabs.inspect"),
  title: modalCopy("fields.title"),
  add: modalCopy("add"),
  dismiss: modalCopy("dismiss"),
};

describe("BrazeToolsDialog", () => {
  it("opens on the Inspect tab and closes from its header", async () => {
    const onClose = jest.fn();
    const { user } = render(<BrazeToolsDialog isOpen onClose={onClose} />);
    expect(screen.getByText(copy.snapshot)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /close/i }));

    expect(onClose).toHaveBeenCalled();
  });

  it("keeps the edited card draft when switching between the tabs", async () => {
    const { user } = render(<BrazeToolsDialog isOpen onClose={jest.fn()} />);
    await user.click(screen.getByRole("radio", { name: copy.notificationTab }));
    await user.clear(screen.getByLabelText(copy.title));
    await user.type(screen.getByLabelText(copy.title), "My draft");

    await user.click(screen.getByRole("radio", { name: copy.inspectTab }));
    await user.click(screen.getByRole("radio", { name: copy.actionTab }));

    expect(screen.getByLabelText(copy.title)).toHaveValue("My draft");
  });

  it("adds a local notification card from the form, then dismisses the local cards", async () => {
    const { user, store } = render(<BrazeToolsDialog isOpen onClose={jest.fn()} />);
    await user.click(screen.getByRole("radio", { name: copy.notificationTab }));

    await user.click(
      screen.getByRole("button", { name: new RegExp(`^${copy.add} ${copy.notificationTab}`) }),
    );

    expect(notificationsContentCardSelector(store.getState())).toEqual([
      expect.objectContaining({ title: "Dummy Title", cta: "Dummy CTA", isMock: true }),
    ]);

    await user.click(screen.getByRole("button", { name: copy.dismiss }));

    expect(notificationsContentCardSelector(store.getState())).toEqual([]);
  });
});
