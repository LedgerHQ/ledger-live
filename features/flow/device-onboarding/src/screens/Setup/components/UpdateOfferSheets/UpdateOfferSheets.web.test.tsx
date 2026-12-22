import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { englishCopy } from "../../../../__tests__/englishCopy";
import { fillCopy } from "../../../../__tests__/fillCopy";
import { updateOfferTestIds } from "../../../../testIds";
import { UpdateOfferSheets } from "./UpdateOfferSheets";
import type { UpdateOfferSheetsProps } from "./types";

const onboarding = englishCopy.deviceOnboarding;
const COPY = { en: { translation: englishCopy } };
const offered = { current: "2.1.0", available: "5.4.3" };

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const lumen = jest.requireActual("../../../../__tests__/mocks/lumenStepper");
  const RequestClose = React.createContext<(open: boolean) => void>(() => undefined);

  function Dialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
      <RequestClose.Provider value={props.onOpenChange}>
        <lumen.Dialog {...props} />
      </RequestClose.Provider>
    );
  }

  function DialogHeader({ onClose }: { onClose?: () => void }) {
    const requestClose = React.useContext(RequestClose);
    return (
      <button
        type="button"
        aria-label="Close"
        onClick={() => {
          onClose?.();
          requestClose(false);
        }}
      />
    );
  }

  const overrides: Record<string, unknown> = { Dialog, DialogHeader };
  return new Proxy(lumen, {
    get: (target, name: string) =>
      name in overrides ? overrides[name] : Reflect.get(target, name),
  });
});

function renderSheets(props: Partial<UpdateOfferSheetsProps> = {}) {
  const onUpdate = jest.fn();
  const onSkip = jest.fn();
  const onTrack = jest.fn();
  const allProps: UpdateOfferSheetsProps = {
    update: offered,
    confirmSkip: false,
    suspendSheets: false,
    onUpdate,
    onSkip,
    onTrack,
    ...props,
  };
  const view = render(
    <I18nTestProvider resources={COPY}>
      <UpdateOfferSheets {...allProps} />
    </I18nTestProvider>,
  );
  const rerender = (next: Partial<UpdateOfferSheetsProps>) =>
    view.rerender(
      <I18nTestProvider resources={COPY}>
        <UpdateOfferSheets {...allProps} {...next} />
      </I18nTestProvider>,
    );

  return { onUpdate, onSkip, onTrack, rerender };
}

function closeActiveDialog(testID: string) {
  fireEvent.click(within(screen.getByTestId(testID)).getByLabelText("Close"));
}

describe("UpdateOfferSheets on the web", () => {
  it("should offer the update with both OS versions", () => {
    renderSheets();

    const offerDialog = within(screen.getByTestId(updateOfferTestIds.offerSheet));
    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
    expect(offerDialog.getByText(onboarding.setup.updateOffer.title)).toBeVisible();
    expect(
      offerDialog.getByText(fillCopy(onboarding.setup.updateOffer.versions, offered)),
    ).toBeVisible();
    expect(offerDialog.getByText(onboarding.setup.updateOffer.description)).toBeVisible();
  });

  it("should start the update from the offer", () => {
    const { onUpdate, onSkip } = renderSheets();

    fireEvent.click(screen.getByTestId(updateOfferTestIds.offerUpdate));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("should ask to confirm the skip when the offer is closed", () => {
    const { onSkip } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);

    expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
    expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("should start the update again from the skip confirmation", () => {
    const { onUpdate, onSkip } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    fireEvent.click(screen.getByTestId(updateOfferTestIds.skipUpdate));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
  });

  it("should skip the update from the skip action", () => {
    const { onUpdate, onSkip } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    fireEvent.click(screen.getByTestId(updateOfferTestIds.skipConfirm));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("should skip the update when dismissing the skip confirmation", () => {
    const { onUpdate, onSkip } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    closeActiveDialog(updateOfferTestIds.skipSheet);

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("should skip once when the close button reports the close twice in a row", () => {
    const { onSkip } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    const closeButton = within(screen.getByTestId(updateOfferTestIds.skipSheet)).getByLabelText(
      "Close",
    );
    fireEvent.click(closeButton);
    fireEvent.click(closeButton);

    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("should open on the skip confirmation after an abandoned update", () => {
    renderSheets({ confirmSkip: true });

    expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
    expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
  });

  it("should not skip when the confirmation hides behind another dialog", () => {
    const { rerender, onSkip } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    rerender({ suspendSheets: true });

    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
    expect(onSkip).not.toHaveBeenCalled();

    rerender({ suspendSheets: false });
    expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
  });

  it("should offer the update again once a new offer comes in", () => {
    const { rerender } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    rerender({ update: null });
    rerender({ update: offered });

    expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toBeVisible();
    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
  });

  it("should keep both dialogs closed without an offer", () => {
    renderSheets({ update: null });

    expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
  });

  it("should report each dialog once and each answer once, for the consumer's analytics", () => {
    const { onTrack } = renderSheets();

    closeActiveDialog(updateOfferTestIds.offerSheet);
    fireEvent.click(screen.getByTestId(updateOfferTestIds.skipConfirm));

    expect(onTrack.mock.calls.map(([event]) => event)).toEqual([
      { type: "shown", sheet: "offer" },
      { type: "pressed", sheet: "offer", button: "close" },
      { type: "shown", sheet: "confirmSkip" },
      { type: "pressed", sheet: "confirmSkip", button: "skip" },
    ]);
  });

  it("should not report the dialog again when it comes back from under another dialog", () => {
    const { onTrack, rerender } = renderSheets();

    rerender({ suspendSheets: true });
    rerender({ suspendSheets: false });

    expect(onTrack.mock.calls).toEqual([[{ type: "shown", sheet: "offer" }]]);
  });

  it("should report the dialog again for a new offer", () => {
    const { onTrack, rerender } = renderSheets();

    rerender({ update: null });
    rerender({ update: offered });

    expect(onTrack.mock.calls).toEqual([
      [{ type: "shown", sheet: "offer" }],
      [{ type: "shown", sheet: "offer" }],
    ]);
  });

  it("should report the update pressed on the skip confirmation", () => {
    const { onTrack } = renderSheets({ confirmSkip: true });

    fireEvent.click(screen.getByTestId(updateOfferTestIds.skipUpdate));

    expect(onTrack).toHaveBeenCalledWith({
      type: "pressed",
      sheet: "confirmSkip",
      button: "update",
    });
  });
});
