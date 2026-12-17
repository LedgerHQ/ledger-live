import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen, within } from "tests/testSetup";
import { Dialog, DialogContent } from "@ledgerhq/lumen-ui-react";
import {
  DeviceIntentExecutorHeaderContext,
  DeviceIntentTrackingProvider,
} from "@ledgerhq/live-dmk-shared/react";
import { trackDrawerCloseButtonClicked } from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { SignTransactionIntentComponentLWD } from "./componentLWD";

jest.mock("~/renderer/animations", () => ({ __esModule: true, default: () => null }));
jest.mock("~/renderer/components/DeviceAction/animations", () => ({
  getDeviceAnimation: () => null,
}));

jest.mock("LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent", () => ({
  ...jest.requireActual("LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent"),
  trackDrawerCloseButtonClicked: jest.fn(),
}));

const extraProps = { sponsoredTransfer: false, onDeviceConfirmationShown: jest.fn() };
const sponsoredExtraProps = { ...extraProps, sponsoredTransfer: true, deviceName: "Lily's Flex" };
const headerContextValue = { requestHeaderOverride: () => () => undefined };
const trackingContextValue = { sourceFlow: "send" as const };

function renderInDeviceIntentDialog(intentComponent: React.ReactElement) {
  const onOpenChange = jest.fn();
  const view = render(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DeviceIntentTrackingProvider value={trackingContextValue}>
          <DeviceIntentExecutorHeaderContext.Provider value={headerContextValue}>
            {intentComponent}
          </DeviceIntentExecutorHeaderContext.Provider>
        </DeviceIntentTrackingProvider>
      </DialogContent>
    </Dialog>,
  );
  return { ...view, onOpenChange };
}

describe("SignTransactionIntentComponentLWD", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each(["pending", "device-signature-requested"] as const)(
    "asks to continue on the device while a standard send is %s",
    type => {
      render(
        <SignTransactionIntentComponentLWD
          jobState={{ type, deviceModelId: DeviceModelId.stax }}
          extraProps={extraProps}
          onClose={jest.fn()}
        />,
      );

      expect(screen.getByTestId("send-signature-title")).toHaveTextContent(
        "Continue on your Ledger Stax",
      );
      expect(extraProps.onDeviceConfirmationShown).toHaveBeenCalledTimes(1);
    },
  );

  it("shows a loader until the device is asked to sign a sponsored transfer", () => {
    render(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "pending", deviceModelId: DeviceModelId.stax }}
        extraProps={sponsoredExtraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-signature-loading")).toBeVisible();
    expect(screen.queryByTestId("send-signature-prompt")).toBeNull();
    expect(extraProps.onDeviceConfirmationShown).not.toHaveBeenCalled();
  });

  it("titles the sponsored transfer signature", () => {
    render(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.stax }}
        extraProps={{ ...extraProps, sponsoredTransfer: true }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-signature-title")).toHaveTextContent("Confirm transfer");
  });

  it("names the device that signs a sponsored transfer", () => {
    render(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.europa }}
        extraProps={sponsoredExtraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText("Lily's Flex")).toBeVisible();
  });

  it("titles a sponsored transfer's dialog as the second of the two signatures", () => {
    renderInDeviceIntentDialog(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.europa }}
        extraProps={sponsoredExtraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-sponsored-step-header")).toHaveTextContent("Step 2 of 2");
    expect(screen.getAllByText("Confirm transfer")).toHaveLength(1);
  });

  it("keeps the default dialog header for a standard send", () => {
    renderInDeviceIntentDialog(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.europa }}
        extraProps={{ ...extraProps, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByTestId("send-sponsored-step-header")).toBeNull();
    expect(screen.queryByText("Lily's Flex")).toBeNull();
  });

  it("tracks no header close while the device is signing", async () => {
    const { user } = renderInDeviceIntentDialog(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.europa }}
        extraProps={sponsoredExtraProps}
        onClose={jest.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /close/i }));

    expect(trackDrawerCloseButtonClicked).not.toHaveBeenCalled();
  });

  it("tracks the header close and closes the dialog once the device is done", async () => {
    const { user, onOpenChange } = renderInDeviceIntentDialog(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "cancelled", retry: jest.fn() }}
        extraProps={sponsoredExtraProps}
        onClose={jest.fn()}
      />,
    );

    await user.click(
      within(screen.getByTestId("send-sponsored-step-header")).getByRole("button", {
        name: /close/i,
      }),
    );

    expect(trackDrawerCloseButtonClicked).toHaveBeenCalledWith({
      sourceFlow: "send",
      extraProperties: {},
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the broadcast loader once signed", () => {
    render(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "signed", signedOperation: {} as never }}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-signature-loading")).toHaveTextContent(
      "Broadcasting transaction...",
    );
  });

  it("offers to retry or close after a refusal on the device", async () => {
    const retry = jest.fn();
    const onClose = jest.fn();
    const { user } = render(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "cancelled", retry }}
        extraProps={extraProps}
        onClose={onClose}
      />,
    );

    expect(screen.getByText("Transaction canceled")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("offers to retry or close after a signing failure", async () => {
    const retry = jest.fn();
    const onClose = jest.fn();
    const { user } = render(
      <SignTransactionIntentComponentLWD
        jobState={{ type: "error", error: new Error("signing failed"), retry }}
        extraProps={extraProps}
        onClose={onClose}
      />,
    );

    expect(screen.getByTestId("send-signature-error")).toBeVisible();
    await user.click(screen.getByTestId("send-signature-error-retry"));
    await user.click(screen.getByTestId("send-signature-error-close"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
