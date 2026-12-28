import React from "react";
import { fireEvent, screen } from "@testing-library/react-native";
import { ContactIdSchema } from "@domain/entity-contact";
import { CHOSEN_AVATAR_TEST_URL, DEFAULT_AVATAR_TEST_URL } from "@features/platform-avatar/testing";
import { PaySuccess } from "../PaySuccess";
import type { PaySuccessProps } from "../PaySuccess.types";
import { PaySuccessView } from "../PaySuccessView";
import { makePaySuccessStore, renderPaySuccess } from "./shared";

const baseProps: PaySuccessProps = {
  recipient: { id: ContactIdSchema.parse("contact-ada"), name: "Ada", isMe: false },
  recipientLabel: "Ada",
  amountFormatted: "100 USDC",
  canViewTransaction: true,
  onViewTransaction: jest.fn(),
  onClose: jest.fn(),
};

function renderStep(overrides: Partial<PaySuccessProps> = {}) {
  return renderPaySuccess(<PaySuccess {...baseProps} {...overrides} />);
}

describe("PaySuccess (Native)", () => {
  it("should render the recipient headline and amount", () => {
    renderStep();

    expect(screen.getByTestId("pay-success-step")).toBeVisible();
    expect(screen.getByTestId("pay-success-title")).toHaveTextContent("You paid Ada");
    expect(screen.getByText("100 USDC")).toBeVisible();
  });

  it("should render amount, estimated time and from when the debug summary is provided", () => {
    renderStep({
      fromAccountName: "Ethereum 1",
      networkIcon: { ledgerId: "ethereum", ticker: "ETH" },
      estimatedTime: "~12s",
    });

    expect(screen.getByText("Amount")).toBeVisible();
    expect(screen.getAllByText("100 USDC")).toHaveLength(2);
    expect(screen.getByText("Est. time")).toBeVisible();
    expect(screen.getByText("~12s")).toBeVisible();
    expect(screen.getByText("From")).toBeVisible();
    expect(screen.getByText("Ethereum 1")).toBeVisible();
    expect(screen.getByTestId("pay-success-summary-icon")).toBeVisible();
  });

  it("should fall back to a generic avatar when no contact is matched", () => {
    renderStep({ recipient: undefined, recipientLabel: "0x1ad2...c53034" });

    expect(screen.getByTestId("pay-success-step")).toBeVisible();
    expect(screen.getByTestId("pay-success-title")).toHaveTextContent("You paid 0x1ad2...c53034");
    expect(screen.getByText("100 USDC")).toBeVisible();
  });

  it("should hide the view transaction button when the operation is not available", () => {
    renderStep({ canViewTransaction: false });

    expect(screen.queryByTestId("pay-success-view-transaction")).not.toBeOnTheScreen();
  });

  it("should call onViewTransaction when the view transaction button is pressed", () => {
    const onViewTransaction = jest.fn();
    renderStep({ onViewTransaction });

    fireEvent.press(screen.getByTestId("pay-success-view-transaction"));

    expect(onViewTransaction).toHaveBeenCalledTimes(1);
  });

  it("should call onClose when the header close button is pressed", () => {
    const onClose = jest.fn();
    renderStep({ onClose });

    fireEvent.press(screen.getByTestId("pay-success-header-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should call onClose when the close button is pressed", () => {
    const onClose = jest.fn();
    renderStep({ onClose });

    fireEvent.press(screen.getByTestId("pay-success-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe("Me recipient", () => {
    const me = { id: ContactIdSchema.parse("contact-me"), name: "Me", isMe: true };

    it("shows the chosen avatar when the avatar flag is on", () => {
      renderStep({ recipient: me });

      expect(screen.getByTestId("contacts-avatar-contact-me").props.src).toBe(
        CHOSEN_AVATAR_TEST_URL,
      );
    });

    it("shows the default avatar when the avatar flag is off", () => {
      renderPaySuccess(
        <PaySuccess {...baseProps} recipient={me} />,
        makePaySuccessStore({ isAvatarEnabled: false }),
      );

      expect(screen.getByTestId("contacts-avatar-contact-me").props.src).toBe(
        DEFAULT_AVATAR_TEST_URL,
      );
    });

    it("shows the avatar of the given url in the view", () => {
      renderPaySuccess(
        <PaySuccessView
          {...baseProps}
          recipient={me}
          rows={[]}
          meAvatarUrl="https://cdn.test/chosen.png"
        />,
      );

      expect(screen.getByTestId("contacts-avatar-contact-me").props.src).toBe(
        "https://cdn.test/chosen.png",
      );
    });
  });
});
