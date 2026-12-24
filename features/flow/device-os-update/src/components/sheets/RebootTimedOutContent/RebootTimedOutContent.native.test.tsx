import React from "react";
import type { DeviceActionModelId } from "@features/platform-device-action-content";
import { fireEvent, render, screen } from "../../../__tests__/render";
import { RebootTimedOutContent } from "./RebootTimedOutContent";

function renderContent({
  actionModelId = "stax" as DeviceActionModelId | null,
  onContinue = jest.fn(),
  onCancel = jest.fn(),
} = {}) {
  const rendered = render(
    <RebootTimedOutContent
      actionModelId={actionModelId}
      onContinue={onContinue}
      onCancel={onCancel}
    />,
  );
  fireEvent(screen.getByTestId("os-update-reboot-steps"), "layout", {
    nativeEvent: { layout: { width: 300 } },
  });
  return rendered;
}

describe("RebootTimedOutContent", () => {
  it("tells how to restart a touchscreen device with its power button", () => {
    renderContent({ actionModelId: "apex" });

    expect(screen.getByTestId("os-update-reboot-timed-out")).toBeVisible();
    expect(screen.getByTestId("os-update-reboot-illustration")).toBeVisible();
    expect(screen.getByText("Connection timed out")).toBeVisible();
    expect(screen.getByText(/unplug the cable/)).toBeVisible();
    expect(screen.getByText(/Press and hold the power button/)).toBeVisible();
    expect(screen.getByText("Update Mode")).toBeVisible();
  });

  it.each(["nanoS", "nanoSP", "nanoX"] as const)(
    "tells how to restart a %s with its left button",
    actionModelId => {
      renderContent({ actionModelId });

      expect(screen.getByText(/Press and hold the left button/)).toBeVisible();
      expect(screen.getByText("Bootloader")).toBeVisible();
    },
  );

  it("tells a touchscreen device to be turned off with its power button", () => {
    renderContent({ actionModelId: "apex" });

    expect(screen.getByText(/press and hold the power button until it turns off/)).toBeVisible();
  });

  it("tells a Nano X to be turned off with its left button", () => {
    renderContent({ actionModelId: "nanoX" });

    expect(screen.getByText(/press and hold the left button until it turns off/)).toBeVisible();
  });

  it.each(["nanoS", "nanoSP"] as const)(
    "only tells a %s to be unplugged, since it has no battery",
    actionModelId => {
      renderContent({ actionModelId });

      expect(screen.getByText(/unplug the cable/)).toBeVisible();
      expect(screen.queryByText(/until it turns off/)).toBeNull();
    },
  );

  it("still tells how to restart a device of an unknown model, without its illustration", () => {
    renderContent({ actionModelId: null });

    expect(screen.queryByTestId("os-update-reboot-illustration")).toBeNull();
    expect(screen.getByText(/Press and hold the power button/)).toBeVisible();
  });

  it("warns the update may have to continue on desktop", () => {
    renderContent();

    expect(screen.getByText(/Ledger Wallet desktop app/)).toBeVisible();
  });

  it("continues and cancels the update independently", async () => {
    const onContinue = jest.fn();
    const onCancel = jest.fn();
    const { user } = renderContent({ onContinue, onCancel });

    await user.press(screen.getByText("Continue OS update"));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();

    await user.press(screen.getByText("Cancel OS update"));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
