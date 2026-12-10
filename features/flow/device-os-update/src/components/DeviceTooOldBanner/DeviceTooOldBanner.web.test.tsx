import React from "react";
import { render, screen } from "../../__tests__/render";
import { DeviceTooOldBanner } from "./DeviceTooOldBanner";

describe("DeviceTooOldBanner (web)", () => {
  it("tells that the firmware is too old to be updated", () => {
    render(<DeviceTooOldBanner />);

    expect(
      screen.getByText(
        "Device firmware version too old to be updated. Contact Ledger Support for a replacement.",
      ),
    ).toBeVisible();
  });

  it("opens Ledger support", async () => {
    const { user, ports } = render(<DeviceTooOldBanner />);

    await user.click(screen.getByRole("button", { name: "Contact support" }));

    expect(ports.openSupport).toHaveBeenCalledTimes(1);
  });
});
