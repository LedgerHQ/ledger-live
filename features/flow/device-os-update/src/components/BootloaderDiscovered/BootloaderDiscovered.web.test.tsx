import React from "react";
import { track, trackPage } from "@shared/analytics";
import { OsUpdateButton, OsUpdatePage } from "../../analytics/analyticsTypes";
import { render, screen } from "../../__tests__/render";
import { BootloaderDiscovered } from "./BootloaderDiscovered";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(() => Promise.resolve()),
  trackPage: jest.fn(),
}));

const shared = {
  platform: "lwd",
  modelId: "stax",
  transport: "usb",
  mode: "bootloaderRepair",
};

describe("BootloaderDiscovered", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("tells the user the device is in bootloader mode", () => {
    render(<BootloaderDiscovered analyticsModelId="stax" wired onContinue={jest.fn()} />);

    expect(screen.getByText("Device in Bootloader mode.")).toBeVisible();
  });

  it("tracks the bootloader page on the Desktop platform", () => {
    render(<BootloaderDiscovered analyticsModelId="stax" wired onContinue={jest.fn()} />);

    expect(trackPage).toHaveBeenCalledWith({
      category: OsUpdatePage.BOOTLOADER_DETECTED,
      props: shared,
    });
  });

  it("tracks the click and opens the repair on continue", async () => {
    const onContinue = jest.fn();
    const { user } = render(
      <BootloaderDiscovered analyticsModelId="stax" wired onContinue={onContinue} />,
    );

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: OsUpdateButton.CONTINUE,
      page: OsUpdatePage.BOOTLOADER_DETECTED,
      ...shared,
    });
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
