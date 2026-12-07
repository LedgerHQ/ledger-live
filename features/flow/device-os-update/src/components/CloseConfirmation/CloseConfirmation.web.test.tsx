import React from "react";
import { render, screen } from "../../__tests__/render";
import { CloseConfirmation } from "./CloseConfirmation";

describe("CloseConfirmation", () => {
  it("shows nothing while closed", () => {
    render(<CloseConfirmation isOpen={false} onContinue={jest.fn()} onCancel={jest.fn()} />);

    expect(screen.queryByTestId("os-update-close-confirmation")).toBeNull();
  });

  it("shows the warning when open", () => {
    render(<CloseConfirmation isOpen onContinue={jest.fn()} onCancel={jest.fn()} />);

    expect(screen.getByText("OS update is in progress")).toBeVisible();
  });

  it("is named after its title", () => {
    render(<CloseConfirmation isOpen onContinue={jest.fn()} onCancel={jest.fn()} />);

    expect(
      screen.getByTestId("os-update-close-confirmation").closest("[aria-labelledby]"),
    ).toHaveAccessibleName("OS update is in progress");
  });

  it("continues the update on the primary action", async () => {
    const onContinue = jest.fn();
    const onCancel = jest.fn();
    const { user } = render(
      <CloseConfirmation isOpen onContinue={onContinue} onCancel={onCancel} />,
    );

    await user.click(screen.getByTestId("os-update-close-confirmation-continue"));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("cancels the update on the secondary action", async () => {
    const onContinue = jest.fn();
    const onCancel = jest.fn();
    const { user } = render(
      <CloseConfirmation isOpen onContinue={onContinue} onCancel={onCancel} />,
    );

    await user.click(screen.getByTestId("os-update-close-confirmation-cancel"));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onContinue).not.toHaveBeenCalled();
  });
});
