import { act, renderHook } from "@testing-library/react-native";
import { track } from "@shared/analytics";
import React, { type ReactNode } from "react";
import { TestProviders } from "../../__tests__/TestProviders";
import { englishCopy } from "../../__tests__/englishCopy";
import { useRecoverRestoreViewModel } from "./useRecoverRestoreViewModel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

function Providers({ children }: Readonly<{ children: ReactNode }>) {
  return <TestProviders resources={{ en: { translation: englishCopy } }}>{children}</TestProviders>;
}

const device = { deviceType: "stax", deviceVersions: { firmwareVersion: "1.8.0" } };

describe("useRecoverRestoreViewModel", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
  });

  it("should forward the experimental header flag to the close bar", () => {
    const props = { ...device, onClose: jest.fn(), onContinue: jest.fn() };
    const withFlag = renderHook(
      () => useRecoverRestoreViewModel({ ...props, hasExperimentalHeader: true }),
      { wrapper: Providers },
    );
    const withoutFlag = renderHook(() => useRecoverRestoreViewModel(props), { wrapper: Providers });

    expect(withFlag.result.current.hasExperimentalHeader).toBe(true);
    expect(withoutFlag.result.current.hasExperimentalHeader).toBe(false);
  });

  it("should track close and then leave the screen", () => {
    const onClose = jest.fn();
    const { result } = renderHook(
      () => useRecoverRestoreViewModel({ ...device, onClose, onContinue: jest.fn() }),
      { wrapper: Providers },
    );

    act(() => result.current.onClose());

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "close",
      page: "Onboarding - Restore with Recover",
      sourceFlow: "onboarding",
      source: "Onboarding - Restore",
      seedConfiguration: "recover_seed",
      deviceType: "stax",
      onboardingDeviceVersion: "1.8.0",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should track the CTA and then open Recover", () => {
    const onContinue = jest.fn();
    const { result } = renderHook(
      () => useRecoverRestoreViewModel({ ...device, onClose: jest.fn(), onContinue }),
      { wrapper: Providers },
    );

    act(() => result.current.onContinue());

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Continue to Ledger Recover",
      page: "Onboarding - Restore with Recover",
      sourceFlow: "onboarding",
      source: "Onboarding - Restore",
      seedConfiguration: "recover_seed",
      deviceType: "stax",
      onboardingDeviceVersion: "1.8.0",
    });
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("should send the firmware on entry and the updated one after an OS update", () => {
    const deviceVersions = { firmwareVersionOnEntry: "1.6.1", firmwareVersion: "1.8.0" };
    const { result } = renderHook(
      () =>
        useRecoverRestoreViewModel({
          deviceType: "stax",
          deviceVersions,
          onClose: jest.fn(),
          onContinue: jest.fn(),
        }),
      { wrapper: Providers },
    );

    act(() => result.current.onContinue());

    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ onboardingDeviceVersion: "1.6.1", updatedDeviceVersion: "1.8.0" }),
    );
  });
});
