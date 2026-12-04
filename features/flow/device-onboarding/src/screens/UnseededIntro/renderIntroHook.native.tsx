import React, { type ReactNode } from "react";
import { renderHook } from "@testing-library/react-native";
import { TestProviders } from "../../__tests__/TestProviders";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { DeviceOnboardingFlowPorts } from "../../model/ports";
import type { UnseededIntroScreenProps } from "./types";
import { useUnseededIntroViewModel } from "./useUnseededIntroViewModel";

const ports: DeviceOnboardingFlowPorts = { renderCounterfeitWarning: () => null };

function Providers({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <TestProviders resources={{ en: { translation: {} } }}>
      <DeviceOnboardingFlowPortsProvider ports={ports}>
        {children}
      </DeviceOnboardingFlowPortsProvider>
    </TestProviders>
  );
}

export type IntroProps = Omit<UnseededIntroScreenProps, "counterfeitWarningEnabled">;

export function renderIntroHook(useProps: () => IntroProps, counterfeitWarningEnabled: boolean) {
  return renderHook(() => useUnseededIntroViewModel({ ...useProps(), counterfeitWarningEnabled }), {
    wrapper: Providers,
  });
}
