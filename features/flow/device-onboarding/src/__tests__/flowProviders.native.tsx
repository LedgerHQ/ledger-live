import React, { type ReactNode } from "react";
import { LinkingProvider } from "@shared/linking";
import { TestProviders } from "./TestProviders";
import { englishCopy } from "./englishCopy";
import { DeviceOnboardingFlowPortsProvider } from "../hooks/DeviceOnboardingFlowPortsProvider";
import type { DeviceOnboardingFlowPorts } from "../model/ports";

/** The providers a flow hook needs: wording, link opening and the app ports. */
export function createFlowWrapper(ports: DeviceOnboardingFlowPorts, openExternal = jest.fn()) {
  function FlowWrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <TestProviders resources={{ en: { translation: englishCopy } }}>
        <LinkingProvider config={{ openExternal }}>
          <DeviceOnboardingFlowPortsProvider ports={ports}>
            {children}
          </DeviceOnboardingFlowPortsProvider>
        </LinkingProvider>
      </TestProviders>
    );
  }
  return { FlowWrapper, openExternal };
}
