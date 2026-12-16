import React from "react";
import { screen } from "@testing-library/react";
import { render } from "tests/testSetup";
import { getKeyRingDeviceInitialization } from "@features/platform-key-ring";
import OpenOrInstallTrustChainApp from "../openOrInstall";
import * as originFlow from "~/renderer/analytics/originFlow";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";

const mockGoNext = jest.fn();

jest.mock("@features/platform-key-ring", () => {
  const actual = jest.requireActual("@features/platform-key-ring");
  return {
    ...actual,
    getKeyRingDeviceInitialization: jest.fn(actual.getKeyRingDeviceInitialization),
  };
});

jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: () => <div data-testid="device-action" />,
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  __esModule: true,
  default: () => ({}),
}));

const mockSetOriginFlow = jest.mocked(originFlow.setOriginFlow);

describe("OpenOrInstallTrustChainApp", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows the unsupported device error instead of an empty step when the key ring needs an OS feature", () => {
    jest.mocked(getKeyRingDeviceInitialization).mockReturnValueOnce({
      kind: "os-feature",
      feature: "key ring support",
      minimumOsVersion: "2.5.0",
    });

    render(<OpenOrInstallTrustChainApp goNext={mockGoNext} />);

    expect(screen.queryByTestId("device-action")).not.toBeInTheDocument();
    expect(screen.getByText("The device needs key ring support from OS 2.5.0")).toBeInTheDocument();
    expect(mockGoNext).not.toHaveBeenCalled();
  });

  it("renders DeviceAction", () => {
    render(<OpenOrInstallTrustChainApp goNext={mockGoNext} />);

    expect(screen.getByTestId("device-action")).toBeInTheDocument();
  });

  it("sets origin flow to Ledger Sync on mount", () => {
    render(<OpenOrInstallTrustChainApp goNext={mockGoNext} />);

    expect(mockSetOriginFlow).toHaveBeenCalledWith(HOOKS_TRACKING_LOCATIONS.ledgerSync);
  });
});
