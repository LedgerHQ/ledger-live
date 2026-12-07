// oxlint-disable typescript/consistent-type-assertions
import React from "react";
import { track } from "@shared/analytics";
import type { OsUpdate } from "@domain/entity-device-os-update";
import { render, screen } from "../../__tests__/render";
import { OsUpdateBanner } from "./OsUpdateBanner";
import type { OsUpdateBannerProps } from "./useOsUpdateBannerViewModel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(() => Promise.resolve()),
}));

const osUpdate = { finalFirmware: { name: "1.8.0-il3", version: "1.8.0" } } as OsUpdate;

function DeviceIcon() {
  return null;
}

function setup(props: Partial<OsUpdateBannerProps> = {}, osUpdates: OsUpdate[] = [osUpdate]) {
  const onUpdate = jest.fn();
  const utils = render(
    <OsUpdateBanner
      placement="portfolio"
      hasCompletedOnboarding
      hasConnectedDevice
      analyticsModelId="stax"
      DeviceIcon={DeviceIcon}
      onUpdate={onUpdate}
      {...props}
    />,
    { deviceOsUpdate: { osUpdates } },
  );
  return { ...utils, onUpdate };
}

describe("OsUpdateBanner (web)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows the button in the portfolio placement", async () => {
    const { user, onUpdate } = setup();

    await user.click(screen.getByRole("button", { name: "OS update available" }));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ page: "portfolio" }),
    );
  });

  it("shows the card with the version in the my ledger placement", async () => {
    const { user, onUpdate } = setup({ placement: "myLedger" });

    expect(screen.getByText("Ledger OS update available")).toBeVisible();
    expect(screen.getByText("Version 1.8.0-il3")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it("disables the update button of the my ledger card", async () => {
    const { user, onUpdate } = setup({ placement: "myLedger", disabled: true });

    expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Update" }));

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("tells to uninstall the apps in the my ledger card when the update requires it", () => {
    setup({ placement: "myLedger", requiresAppsRemoval: true });

    expect(screen.getByText("Uninstall all apps before updating")).toBeVisible();
  });

  it.each([
    ["the update does not require it", { placement: "myLedger" as const }],
    ["in the portfolio placement", { placement: "portfolio" as const, requiresAppsRemoval: true }],
  ])("does not tell to uninstall the apps when %s", (_, props) => {
    setup(props);

    expect(screen.queryByTestId("os-update-remove-apps-hint")).toBeNull();
  });

  it("does not track an impression while the banner renders nothing", () => {
    setup({}, []);

    expect(track).not.toHaveBeenCalledWith("banner_impression", expect.anything());
  });

  it("does not track an impression while it is held back", () => {
    setup({ isImpressionTracked: false });

    expect(screen.getByTestId("topbar-os-update-button")).toBeVisible();
    expect(track).not.toHaveBeenCalledWith("banner_impression", expect.anything());
  });

  it("tracks the impression once, when the banner first appears", () => {
    const { rerender } = setup({ hasConnectedDevice: false });
    expect(track).not.toHaveBeenCalledWith("banner_impression", expect.anything());

    const props = {
      placement: "portfolio" as const,
      hasCompletedOnboarding: true,
      analyticsModelId: "stax",
      DeviceIcon,
      onUpdate: jest.fn(),
    };
    rerender(<OsUpdateBanner {...props} hasConnectedDevice />);
    rerender(<OsUpdateBanner {...props} hasConnectedDevice />);

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("banner_impression", {
      banner: "OS update",
      page: "portfolio",
      modelId: "stax",
    });
  });

  it("shows the button from hasOsUpdate when no OS update is resolved", () => {
    setup({ hasOsUpdate: true }, []);

    expect(screen.getByRole("button", { name: "OS update available" })).toBeVisible();
  });

  it("hides the button when hasOsUpdate is false, even with a resolved OS update", () => {
    setup({ hasOsUpdate: false });

    expect(screen.queryByTestId("topbar-os-update-button")).toBeNull();
  });

  it.each([
    ["has no update", {}, []],
    ["has no connected device", { hasConnectedDevice: false }, [osUpdate]],
    ["onboarding is not completed", { hasCompletedOnboarding: false }, [osUpdate]],
  ])("renders nothing when %s", (_, props, osUpdates) => {
    setup(props, osUpdates);

    expect(screen.queryByTestId("topbar-os-update-button")).toBeNull();
  });
});
