import React from "react";
import { fireEvent, screen } from "@testing-library/react";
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
  fromAccountName: "Ethereum 1",
  networkIcon: { ledgerId: "ethereum", ticker: "ETH" },
  onViewTransaction: jest.fn(),
  onClose: jest.fn(),
};

function renderStep(overrides: Partial<PaySuccessProps> = {}) {
  return renderPaySuccess(<PaySuccess {...baseProps} {...overrides} />);
}

describe("PaySuccess (Web)", () => {
  it("renders the recipient headline, amount and from account", () => {
    renderStep();

    expect(screen.getByTestId("pay-success-step")).toBeVisible();
    expect(screen.getByText("You paid Ada")).toBeVisible();
    expect(screen.getAllByText("100 USDC")[0]).toBeVisible();
    expect(screen.getByText("Ethereum 1")).toBeVisible();
  });

  it("shows the network icon on the From row", () => {
    renderStep();

    expect(screen.getByTestId("pay-success-summary-icon")).toBeVisible();
  });

  it("hides the estimated time row when it is not provided", () => {
    renderStep();

    expect(screen.queryByText("Est. time")).not.toBeInTheDocument();
  });

  it("shows the estimated time row when it is provided", () => {
    renderStep({ estimatedTime: "~15s" });

    expect(screen.getByText("Est. time")).toBeVisible();
    expect(screen.getByText("~15s")).toBeVisible();
  });

  it("falls back to a generic avatar when no contact is matched", () => {
    renderStep({ recipient: undefined, recipientLabel: "0x1ad2...c53034" });

    expect(screen.getByTestId("pay-success-step")).toBeVisible();
    expect(screen.getByText("You paid 0x1ad2...c53034")).toBeVisible();
    expect(screen.getAllByText("100 USDC")[0]).toBeVisible();
  });

  it("calls onViewTransaction when the primary CTA is clicked", () => {
    const onViewTransaction = jest.fn();
    renderStep({ onViewTransaction });

    fireEvent.click(screen.getByTestId("pay-success-view-transaction"));

    expect(onViewTransaction).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the close CTA is clicked", () => {
    const onClose = jest.fn();
    renderStep({ onClose });

    fireEvent.click(screen.getByTestId("pay-success-close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides the View transaction CTA when canViewTransaction is false", () => {
    renderStep({ canViewTransaction: false });

    expect(screen.queryByTestId("pay-success-view-transaction")).not.toBeInTheDocument();
    expect(screen.getByTestId("pay-success-close")).toBeVisible();
  });

  it("shows the View transaction CTA by default", () => {
    renderStep();

    expect(screen.getByTestId("pay-success-view-transaction")).toBeVisible();
  });

  describe("Me recipient", () => {
    const me = { id: ContactIdSchema.parse("contact-me"), name: "Me", isMe: true };

    it("shows the chosen avatar when the avatar flag is on", () => {
      renderStep({ recipient: me });

      expect(screen.getByTestId("contacts-avatar-contact-me")).toHaveAttribute(
        "src",
        CHOSEN_AVATAR_TEST_URL,
      );
    });

    it("shows the default avatar when the avatar flag is off", () => {
      renderPaySuccess(
        <PaySuccess {...baseProps} recipient={me} />,
        makePaySuccessStore({ isAvatarEnabled: false }),
      );

      expect(screen.getByTestId("contacts-avatar-contact-me")).toHaveAttribute(
        "src",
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

      expect(screen.getByTestId("contacts-avatar-contact-me")).toHaveAttribute(
        "src",
        "https://cdn.test/chosen.png",
      );
    });
  });
});
