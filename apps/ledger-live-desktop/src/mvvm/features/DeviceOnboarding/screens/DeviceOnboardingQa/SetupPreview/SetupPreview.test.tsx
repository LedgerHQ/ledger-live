import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { SetupPreview } from "./SetupPreview";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

const COPY = {
  en: {
    translation: {
      deviceOnboarding: {
        checks: { close: "Close", idle: { cta: "Start Genuine Check" } },
        setup: {
          title: "Continue on your Ledger device",
          checks: { title: "Genuine & OS check", description: "Verifying your device" },
          pin: { title: "PIN creation", description: "It prevents unwanted access" },
        },
      },
    },
  },
};

function renderPreview() {
  const onClose = jest.fn();
  render(
    <I18nTestProvider resources={COPY}>
      <LinkingProvider config={{ openExternal: jest.fn() }}>
        <SetupPreview onClose={onClose} />
      </LinkingProvider>
    </I18nTestProvider>,
  );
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

  it("should show four stages once a Nano X is picked", () => {
    renderPreview();

    fireEvent.change(screen.getByLabelText("Device model"), { target: { value: "nanoX" } });

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("1/4");
  });

  it("should follow the machine state", () => {
    renderPreview();

    fireEvent.change(screen.getByLabelText("Machine state"), {
      target: { value: "deviceSetup.pin" },
    });

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("PIN creation");
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("3/5");
  });

  it("should not offer the device name state to a Nano X", () => {
    renderPreview();

    fireEvent.change(screen.getByLabelText("Device model"), { target: { value: "nanoX" } });

    expect(screen.queryByRole("option", { name: "Device name" })).not.toBeInTheDocument();
  });

  it("should fall back to another state when the picked one does not exist on the new model", () => {
    renderPreview();
    fireEvent.change(screen.getByLabelText("Machine state"), {
      target: { value: "deviceSetup.naming" },
    });

    fireEvent.change(screen.getByLabelText("Device model"), { target: { value: "nanoX" } });

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toBeVisible();
  });

  it("should leave the preview from its Close button and from the screen's close button", () => {
    const { onClose } = renderPreview();

    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    fireEvent.click(screen.getByTestId("device-onboarding-setup-close"));

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
