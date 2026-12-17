/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen } from "tests/testSetup";
import { useSignatureViewModel } from "../hooks/useSignatureViewModel";
import { SignatureDeviceActionScreen } from "../SignatureDeviceActionScreen";

jest.mock("@ledgerhq/lumen-ui-react", () => ({
  ...jest.requireActual("@ledgerhq/lumen-ui-react"),
  DialogBody: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
jest.mock("~/renderer/animations", () => ({ __esModule: true, default: () => null }));
jest.mock("~/renderer/components/DeviceAction/animations", () => ({
  getDeviceAnimation: () => null,
}));
jest.mock("../hooks/useSignatureViewModel", () => ({ useSignatureViewModel: jest.fn() }));
jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: ({
    renderDeviceSignatureRequested,
  }: {
    renderDeviceSignatureRequested: (args: {
      device: { deviceId: string; modelId: string; wired: boolean };
      request: unknown;
    }) => React.ReactNode;
  }) =>
    renderDeviceSignatureRequested({
      device: { deviceId: "device-id", modelId: "europa", wired: true },
      request: null,
    }),
}));

function mockViewModel(isSponsoredTransfer: boolean, isSettlingTransfer = false) {
  jest.mocked(useSignatureViewModel).mockReturnValue({
    account: {},
    parentAccount: null,
    transaction: {},
    action: {},
    request: isSettlingTransfer ? null : {},
    onDeviceActionResult: jest.fn(),
    finishWithError: jest.fn(),
    onLockedDeviceShown: jest.fn(),
    onDeviceConfirmationShown: jest.fn(),
    isSponsoredTransfer,
    isSettlingTransfer,
    deviceName: "Lily's Flex",
  } as unknown as ReturnType<typeof useSignatureViewModel>);
}

describe("SignatureDeviceActionScreen", () => {
  it("asks to confirm a sponsored send's transfer on the named device", () => {
    mockViewModel(true);

    render(<SignatureDeviceActionScreen />);

    expect(screen.getByTestId("send-signature-title")).toHaveTextContent("Confirm transfer");
    expect(
      screen.getByText("Follow the instructions displayed on your Secure Screen."),
    ).toBeVisible();
    expect(screen.getByText("Lily's Flex")).toBeVisible();
  });

  it("shows a sent transfer as pending instead of asking for the device", () => {
    mockViewModel(true, true);

    render(<SignatureDeviceActionScreen />);

    expect(screen.getByTestId("send-signature-step")).toHaveTextContent(/\S/);
    expect(screen.queryByTestId("send-signature-title")).toBeNull();
  });

  it("keeps the device prompt of a standard send", () => {
    mockViewModel(false);

    render(<SignatureDeviceActionScreen />);

    expect(screen.getByTestId("send-signature-title")).toHaveTextContent(
      "Continue on your Ledger Flex",
    );
    expect(screen.queryByText("Lily's Flex")).toBeNull();
  });
});
