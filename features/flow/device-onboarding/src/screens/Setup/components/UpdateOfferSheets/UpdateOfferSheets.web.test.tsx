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

function closeHeader(testID: string) {
  fireEvent.click(within(screen.getByTestId(testID)).getByRole("button", { name: /close/i }));
}

describe("UpdateOfferSheets (web)", () => {
  it("should offer the update with both OS versions", () => {
    renderSheets();

    expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toBeVisible();
    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
    expect(screen.getByText(onboarding.setup.updateOffer.title)).toBeVisible();
    expect(
      screen.getByText(fillCopy(onboarding.setup.updateOffer.versions, offered), { exact: false }),
    ).toBeVisible();
  });

  it("should start the update from the offer", () => {
    const { onUpdate, onSkip } = renderSheets();

    fireEvent.click(screen.getByTestId(updateOfferTestIds.offerUpdate));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("should ask to confirm the skip when the offer is closed", () => {
    const { onSkip } = renderSheets();

    closeHeader(updateOfferTestIds.offerSheet);

    expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
    expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("should start the update again from the skip confirmation", () => {
    const { onUpdate, onSkip } = renderSheets();

    closeHeader(updateOfferTestIds.offerSheet);
    fireEvent.click(screen.getByTestId(updateOfferTestIds.skipUpdate));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(screen.queryByTestId(updateOfferTestIds.skipSheet)).toBeNull();
  });

  it("should skip the update from the skip action", () => {
    const { onUpdate, onSkip } = renderSheets();

    closeHeader(updateOfferTestIds.offerSheet);
    fireEvent.click(screen.getByTestId(updateOfferTestIds.skipConfirm));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("should skip once when the skip dialog is closed from its header", () => {
    const { onUpdate, onSkip } = renderSheets();

    closeHeader(updateOfferTestIds.offerSheet);
    closeHeader(updateOfferTestIds.skipSheet);

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("should open on the skip confirmation after the release notes closed", () => {
    renderSheets({ confirmSkip: true });

    expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
    expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
  });

  it("should hide while another sheet is on top, without skipping or double-tracking", () => {
    const { onSkip, onTrack, rerender } = renderSheets();

    expect(onTrack).toHaveBeenCalledWith({ type: "shown", sheet: "offer" });
    onTrack.mockClear();

    rerender({ suspendSheets: true });
    expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
    expect(onSkip).not.toHaveBeenCalled();

    rerender({ suspendSheets: false });
    expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toBeVisible();
    expect(onTrack).not.toHaveBeenCalled();
  });
});
