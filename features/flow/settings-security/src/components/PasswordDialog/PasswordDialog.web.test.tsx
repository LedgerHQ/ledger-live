import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PasswordDialog } from "./PasswordDialog";
import type { PasswordDialogProps } from "./PasswordDialog.types";

const LABELS = {
  title: "Confirm password",
  description: "Data on your phone will be encrypted.",
  inputLabel: "Enter password",
  submit: "Confirm",
  reveal: "Show password",
  hide: "Hide password",
};

function renderDialog(props: Partial<PasswordDialogProps> = {}) {
  const callbacks = {
    onPasswordChange: jest.fn(),
    onToggleReveal: jest.fn(),
    onSubmit: jest.fn().mockResolvedValue(undefined),
    onBack: jest.fn(),
    onClose: jest.fn(),
  };
  render(
    <PasswordDialog
      isOpen
      labels={LABELS}
      password="secret"
      isRevealed={false}
      isSubmitting={false}
      canSubmit
      {...callbacks}
      {...props}
    />,
  );
  return { ...callbacks, user: userEvent.setup() };
}

describe("PasswordDialog", () => {
  it("shows the title, the description and the submit button of the step", () => {
    renderDialog();

    expect(screen.getByRole("heading", { name: "Confirm password" })).toBeVisible();
    expect(screen.getByText("Data on your phone will be encrypted.")).toBeVisible();
    expect(screen.getByTestId("security-password-dialog-submit")).toHaveTextContent("Confirm");
  });

  it("renders nothing while closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByTestId("security-password-dialog")).not.toBeInTheDocument();
  });

  it("hides the password unless it is revealed", () => {
    renderDialog();

    expect(screen.getByTestId("security-password-dialog-input")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("shows the password once revealed", () => {
    renderDialog({ isRevealed: true });

    expect(screen.getByTestId("security-password-dialog-input")).toHaveAttribute("type", "text");
  });

  it("sends what the user types", async () => {
    const { user, onPasswordChange } = renderDialog({ password: "" });

    await user.type(screen.getByTestId("security-password-dialog-input"), "a");

    expect(onPasswordChange.mock.calls).toEqual([["a"]]);
  });

  it("submits from the button and from Enter", async () => {
    const { user, onSubmit } = renderDialog();

    await user.click(screen.getByTestId("security-password-dialog-submit"));
    await user.type(screen.getByTestId("security-password-dialog-input"), "{Enter}");

    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("disables the submit button when there is nothing to submit", () => {
    renderDialog({ canSubmit: false });

    expect(screen.getByTestId("security-password-dialog-submit")).toBeDisabled();
  });

  it("goes back and closes from the header", async () => {
    const { user, onBack, onClose } = renderDialog();

    await user.click(screen.getByRole("button", { name: "Go back" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("blocks going back and closing while the password is stored", async () => {
    const { user, onBack, onClose } = renderDialog({ isSubmitting: true, canSubmit: false });

    expect(screen.queryByRole("button", { name: "Go back" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onBack).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByTestId("security-password-dialog-input")).toBeDisabled();
  });
});
