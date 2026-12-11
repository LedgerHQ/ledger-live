import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceModelInfo } from "@ledgerhq/types-live";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  withFlagOverrides,
  within,
} from "tests/testSetup";
import { DeviceOnboardingQa } from "..";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ConnectDeviceUIStateTypes: {},
  DeviceManagementKitTransport: {
    open: () => new Promise(() => undefined),
  },
  connectDevice: () => ({ subscribe: () => ({ unsubscribe: () => undefined }) }),
  getDeviceManagementKit: () => ({ listConnectedDevices: () => [] }),
  webHidTransportIdentifier: "web-hid",
}));

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function renderQa(options: Parameters<typeof render>[1] = {}) {
  return render(<DeviceOnboardingQa />, options);
}

describe("DeviceOnboardingQa", () => {
  it("should show the machine input switches off when the flag params are off", () => {
    renderQa();

    const switches = screen.getAllByRole("switch");

    expect(switches).toHaveLength(4);
    switches.forEach(toggle => expect(toggle).not.toBeChecked());
  });

  it("should start the machine input switches from the deviceOnboarding flag params", () => {
    renderQa({
      initialState: withFlagOverrides({
        deviceOnboarding: {
          params: { offerLedgerSync: true, connectSeededDevice: true },
        },
      }),
    });

    const switches = screen.getAllByRole("switch");

    expect(switches[0]).toBeChecked();
    expect(switches[1]).toBeChecked();
    expect(switches[2]).not.toBeChecked();
  });

  it("should keep the QA settings when the preview is opened and closed", async () => {
    const { user } = renderQa();
    const applyExits = screen.getByRole("switch", { name: "Apply exits" });
    const openPreview = screen.getByRole("button", { name: "Preview Setup screen" });

    await user.click(applyExits);
    await user.click(openPreview);

    const preview = screen.getByRole("dialog", { name: "Setup screen preview" });
    expect(within(preview).getByText("Continue on your Ledger device")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(preview).not.toBeInTheDocument());
    expect(screen.getByRole("switch", { name: "Apply exits" })).toBe(applyExits);
    expect(applyExits).toBeChecked();
    await waitFor(() => expect(openPreview).toHaveFocus());
  });

  it("should update Setup when the preview controls change the model and stage", async () => {
    const { user } = renderQa();
    await user.click(screen.getByRole("button", { name: "Preview Setup screen" }));
    const preview = within(screen.getByRole("dialog", { name: "Setup screen preview" }));

    await user.click(preview.getByRole("button", { name: "Ledger Nano X" }));
    await user.click(preview.getByRole("button", { name: "PIN creation" }));

    expect(preview.getByText("3/4")).toBeVisible();
    expect(preview.getByText("It prevents unwanted access")).toBeVisible();
  });

  it("should start the funnel as read-only when no device was onboarded", async () => {
    renderQa();

    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    expect(await screen.findByText(/Read-only at entry: yes/)).toBeVisible();
  });

  it("should show the funnel run status while the device connection is pending", async () => {
    renderQa();

    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    expect(await screen.findByTestId("device-onboarding-qa-status")).toHaveTextContent(
      "Status: connecting",
    );
  });

  it("should start the funnel as not read-only when a device was onboarded", async () => {
    renderQa({
      initialState: {
        settings: {
          lastSeenDevice: { modelId: DeviceModelId.stax } as DeviceModelInfo,
        },
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Connect" }));

    expect(await screen.findByText(/Read-only at entry: no/)).toBeVisible();
  });

  it("should return to the QA panel when the funnel is closed before a device connects", async () => {
    renderQa();
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await screen.findByText(/Read-only at entry/);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
    });

    await waitFor(() => expect(screen.getByRole("button", { name: "Connect" })).toBeVisible());
    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent("No exit yet");
  });
});
