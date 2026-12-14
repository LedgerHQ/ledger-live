import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceModelInfo } from "@ledgerhq/types-live";
import { render, screen, waitFor, withFlagOverrides, within } from "tests/testSetup";
import { DeviceOnboardingQa } from "..";
import { COPY } from "../screens/DeviceOnboardingQa/copy";
import { PREVIEW_COPY } from "../screens/DeviceOnboardingQa/SetupPreview/copy";
import { PREVIEW_MACHINE_STATES } from "../screens/DeviceOnboardingQa/SetupPreview/machineStates";
import { PREVIEW_MODELS } from "../screens/DeviceOnboardingQa/SetupPreview/previewPorts";
import { t } from "~/renderer/i18n/init";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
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

function previewStateLabel(value: string) {
  const state = PREVIEW_MACHINE_STATES.find(option => option.value === value);
  if (!state) throw new Error(`No preview state "${value}"`);
  return state.label;
}

const copy = {
  applyExits: t("settings.debug.deviceOnboardingQa.applyExits.label"),
  preview: t("settings.debug.deviceOnboardingQa.preview"),
  connect: t("settings.debug.deviceOnboardingQa.connect"),
  setupTitle: t("deviceOnboarding.setup.title"),
  pinStage: previewStateLabel("deviceSetup.pin"),
  pinDescription: t("deviceOnboarding.setup.pin.description"),
};
const nanoXProductName = PREVIEW_MODELS.find(
  ({ actionModelId }) => actionModelId === "nanoX",
)?.productName;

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
    const applyExits = screen.getByRole("switch", { name: copy.applyExits });
    const openPreview = screen.getByRole("button", { name: copy.preview });

    await user.click(applyExits);
    await user.click(openPreview);

    const preview = screen.getByRole("dialog", { name: PREVIEW_COPY.title });
    expect(within(preview).getByText(copy.setupTitle)).toBeVisible();
    expect(screen.queryByRole("button", { name: copy.connect })).toBeNull();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(preview).not.toBeInTheDocument());
    expect(screen.getByRole("switch", { name: copy.applyExits })).toBe(applyExits);
    expect(applyExits).toBeChecked();
    await waitFor(() => expect(openPreview).toHaveFocus());
  });

  it("should update Setup when the preview controls change the model and stage", async () => {
    const { user } = renderQa();
    await user.click(screen.getByRole("button", { name: copy.preview }));
    const preview = within(screen.getByRole("dialog", { name: PREVIEW_COPY.title }));

    await user.click(preview.getByRole("button", { name: nanoXProductName }));
    await user.click(preview.getByRole("button", { name: copy.pinStage }));

    expect(preview.getByText("3/4")).toBeVisible();
    expect(preview.getByText(copy.pinDescription)).toBeVisible();
  });

  it("should start the funnel as read-only when no device was onboarded", async () => {
    const { user } = renderQa();

    await user.click(screen.getByRole("button", { name: copy.connect }));

    expect(await screen.findByText(`${COPY.readOnlyAtEntry}: ${COPY.yes}`)).toBeVisible();
  });

  it("should show the funnel run status while the device connection is pending", async () => {
    const { user } = renderQa();

    await user.click(screen.getByRole("button", { name: copy.connect }));

    expect(await screen.findByTestId("device-onboarding-qa-status")).toHaveTextContent(
      `${COPY.status}: connecting`,
    );
  });

  it("should start the funnel as not read-only when a device was onboarded", async () => {
    const { user } = renderQa({
      initialState: {
        settings: {
          lastSeenDevice: { modelId: DeviceModelId.stax } as DeviceModelInfo,
        },
      },
    });

    await user.click(screen.getByRole("button", { name: copy.connect }));

    expect(await screen.findByText(`${COPY.readOnlyAtEntry}: ${COPY.no}`)).toBeVisible();
  });

  it("should return to the QA panel when the funnel is closed before a device connects", async () => {
    const { user } = renderQa();
    await user.click(screen.getByRole("button", { name: copy.connect }));
    await screen.findByText(new RegExp(COPY.readOnlyAtEntry));

    await user.click(screen.getByRole("button", { name: COPY.close }));

    await waitFor(() => expect(screen.getByRole("button", { name: copy.connect })).toBeVisible());
    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent("No exit yet");
  });
});
