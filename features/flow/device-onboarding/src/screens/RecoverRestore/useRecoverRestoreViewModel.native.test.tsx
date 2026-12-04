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

const device = { deviceType: "stax", deviceVersion: "1.8.0" };

describe("useRecoverRestoreViewModel", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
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
      deviceVersion: "1.8.0",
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
      deviceVersion: "1.8.0",
    });
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
