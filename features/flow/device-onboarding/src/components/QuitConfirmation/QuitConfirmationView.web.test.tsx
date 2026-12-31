import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuitConfirmationView } from "./QuitConfirmationView";

const defaultProps = {
  isOpen: true,
  title: "Pause setup now?",
  description: "Any unsaved progress on this step will be lost.",
  restart: "You'll need to restart from PIN next time.",
  leaveLabel: "Leave",
  continueLabel: "Continue setup",
  onLeave: jest.fn(),
  onContinue: jest.fn(),
};

describe("QuitConfirmationView (web)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders title, description, restart text, and action buttons with testIds", () => {
    render(<QuitConfirmationView {...defaultProps} />);

    expect(screen.getByTestId("device-onboarding-quit-confirmation")).toBeVisible();
    expect(screen.getByText("Pause setup now?")).toBeVisible();
    expect(screen.getByText(/Any unsaved progress on this step will be lost\./)).toBeVisible();
    expect(screen.getByText(/You'll need to restart from PIN next time\./)).toBeVisible();
    expect(screen.getByTestId("device-onboarding-quit-confirmation-leave")).toBeVisible();
    expect(screen.getByTestId("device-onboarding-quit-confirmation-continue")).toBeVisible();
  });

  it("calls onLeave when clicking Leave", () => {
    render(<QuitConfirmationView {...defaultProps} />);

    fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-leave"));
    expect(defaultProps.onLeave).toHaveBeenCalledTimes(1);
    expect(defaultProps.onContinue).not.toHaveBeenCalled();
  });

  it("calls onContinue when clicking Continue setup or the dialog close button", () => {
    render(<QuitConfirmationView {...defaultProps} />);

    fireEvent.click(screen.getByTestId("device-onboarding-quit-confirmation-continue"));
    expect(defaultProps.onContinue).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(defaultProps.onContinue).toHaveBeenCalledTimes(2);
  });

  it("calls onDismiss, and not onContinue, when closing from the dialog close button", () => {
    const onDismiss = jest.fn();
    render(<QuitConfirmationView {...defaultProps} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByRole("button", { name: /close/i }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(defaultProps.onContinue).not.toHaveBeenCalled();
  });

  it("does not render when closed", () => {
    render(<QuitConfirmationView {...defaultProps} isOpen={false} />);

    expect(screen.queryByTestId("device-onboarding-quit-confirmation")).toBeNull();
  });
});
