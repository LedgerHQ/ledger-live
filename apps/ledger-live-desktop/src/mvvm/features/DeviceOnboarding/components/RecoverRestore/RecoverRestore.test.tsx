import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { recoverRestoreTestIds } from "@features/flow-device-onboarding/testing";
import { track } from "@shared/analytics";
import { fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import { t } from "~/renderer/i18n/init";
import { RecoverRestore } from "./RecoverRestore";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const mockConfirm = jest.fn();
jest.mock("~/renderer/hooks/useRecoverRestoreOnboarding", () => ({
  useRecoverRestoreOnboarding: () => ({ confirmRecoverOnboardingStatus: mockConfirm }),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

const stax: Device = { deviceId: "stax-id", modelId: DeviceModelId.stax, wired: true };

const initialState = withFlagOverrides({
  protectServicesDesktop: { enabled: true, params: { protectId: "protect-prod" } },
});

function renderRestore(onClose = jest.fn()) {
  render(
    <RecoverRestore
      device={stax}
      deviceType="stax"
      deviceVersions={{ firmwareVersion: "1.8.0" }}
      onClose={onClose}
    />,
    { initialState },
  );
  return { onClose };
}

beforeEach(() => jest.clearAllMocks());

describe("RecoverRestore", () => {
  it("should show the Recover restore screen", () => {
    renderRestore();

    expect(screen.getByTestId(recoverRestoreTestIds.screen)).toBeVisible();
    expect(screen.getByText(t("deviceOnboarding.recover.restore.title"))).toBeVisible();
  });

  it("should confirm the onboarding status and open the Recover restore page with the deviceId", () => {
    renderRestore();

    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/recover/protect-prod" }),
      { state: { deviceId: "stax-id" } },
    );
  });

  it("should send the continue event once", () => {
    renderRestore();

    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "Continue to Ledger Recover",
        page: "Onboarding - Restore with Recover",
        seedConfiguration: "recover_seed",
      }),
    );
  });

  it("should close without navigating", () => {
    const { onClose } = renderRestore();

    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.close));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockConfirm).not.toHaveBeenCalled();
  });
});
