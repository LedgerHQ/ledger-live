import React from "react";
import { fireEvent, render, screen, waitFor, within } from "tests/testSetup";
import { SetupPreview } from "./SetupPreview";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function renderPreview() {
  const onClose = jest.fn();
  render(<SetupPreview onClose={onClose} />);
  return { onClose };
}

describe("SetupPreview", () => {
  it("should show the first of five stages of a Stax", () => {
    renderPreview();

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent(
      "Genuine & OS check",
    );
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("1/5");
  });

  it("should leave the preview from its Close button and from the screen's close button", () => {
    const { onClose } = renderPreview();

    const preview = screen.getByRole("dialog", { name: "Setup screen preview" });
    const controls = within(preview).getByRole("complementary");

    fireEvent.click(within(controls).getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByTestId("device-onboarding-setup-close"));

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("should restore focus only after unmounting in StrictMode", () => {
    const onCloseAutoFocus = jest.fn();
    const { unmount } = render(
      <SetupPreview onClose={jest.fn()} onCloseAutoFocus={onCloseAutoFocus} />,
      { reactStrictMode: true },
    );

    expect(screen.getByRole("dialog", { name: "Setup screen preview" })).toHaveFocus();
    expect(onCloseAutoFocus).not.toHaveBeenCalled();

    unmount();

    expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
  });

  it("should open the info dialog from the card of a stage", () => {
    renderPreview();

    fireEvent.click(screen.getByRole("button", { name: "Set up choice" }));
    fireEvent.click(screen.getByTestId("device-onboarding-setup-info-card"));

    expect(screen.getByTestId("device-onboarding-setup-info-sheet")).toBeVisible();
  });

  it("should keep the info dialog closed while another dialog is on top", () => {
    renderPreview();
    fireEvent.click(screen.getByRole("button", { name: "Set up choice" }));
    fireEvent.click(screen.getByRole("button", { name: "On" }));

    fireEvent.click(screen.getByTestId("device-onboarding-setup-info-card"));

    expect(screen.queryByTestId("device-onboarding-setup-info-sheet")).toBeNull();
  });

  it("should give the focus back to the info card when its dialog closes", async () => {
    renderPreview();
    fireEvent.click(screen.getByRole("button", { name: "Set up choice" }));
    const card = screen.getByTestId("device-onboarding-setup-info-card");
    fireEvent.click(card);

    fireEvent.click(
      within(screen.getByTestId("device-onboarding-setup-info-sheet")).getByRole("button", {
        name: "Close",
      }),
    );

    await waitFor(() => expect(card).toHaveFocus());
  });
});
