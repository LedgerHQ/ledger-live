import React from "react";
import { BackHandler } from "react-native";
import { Observable } from "rxjs";
import type { SignatureRequest } from "@ledgerhq/live-common/flows/send/hooks/useSendFlowSignatureCore";
import type { SignTransactionIntent } from "@ledgerhq/live-common/intents/signTransactionIntent";
import type { InitializationInput } from "LLM/components/DeviceIntentExecutor";
import { useFeature } from "@features/platform-feature-flags";
import { render, screen } from "@tests/test-renderer";
import { SignatureScreen } from "../index";
import * as UseSignatureViewModelModule from "../hooks/useSignatureViewModel";
import * as UseSignatureDeviceActionViewModelModule from "../hooks/useSignatureDeviceActionViewModel";
import { createBitcoinTransaction } from "../../CoinControl/hooks/__tests__/helpers";
import { createMockAccount } from "../../Recipient/hooks/__tests__/accounts";

type SignatureViewModel = ReturnType<typeof UseSignatureViewModelModule.useSignatureViewModel>;
type SignatureDeviceActionViewModel = ReturnType<
  typeof UseSignatureDeviceActionViewModelModule.useSignatureDeviceActionViewModel
>;

const mockAccount = createMockAccount({ id: "account-1" });
const mockParentAccount = createMockAccount({ id: "account-0" });
const mockTransaction = createBitcoinTransaction();
const mockRequest: SignatureRequest = {
  account: mockAccount,
  parentAccount: null,
  transaction: mockTransaction,
};
const mockDeviceInitializationInput = {
  appName: "Bitcoin",
  dependencies: [],
  requireLatestFirmware: false,
} satisfies InitializationInput;
const mockSignatureIntent = {
  uuid: "signature-intent",
  label: "Sign transaction",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: false,
  job: () => new Observable(),
  component: () => null,
  input: mockRequest,
} satisfies SignTransactionIntent;

const mockDeviceIntentExecutor = jest.fn();
const mockSignatureDeviceActionView = jest.fn();

jest.mock("@ledgerhq/live-common/firebase/featureFlags", () => ({
  getFeature: jest.fn(),
}));

jest.mock("@features/platform-feature-flags-firebase", () => ({
  formatToFirebaseFeatureId: (featureId: string) => featureId,
}));

jest.mock("@features/platform-feature-flags", () => ({
  useFeature: jest.fn(),
  useFeatureFlags: jest.fn(() => ({})),
}));

jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  __esModule: true,
  DeviceIntentExecutor: (props: unknown) => {
    mockDeviceIntentExecutor(props);
    return null;
  },
}));

jest.mock("../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: jest.fn(() => ({ flow: "send" })),
}));

let mockSponsoredPhase = "IDLE";
jest.mock("../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({ state: { phase: mockSponsoredPhase } }),
}));

jest.mock("../hooks/useSignatureViewModel", () => ({
  useSignatureViewModel: jest.fn(),
}));

jest.mock("../hooks/useSignatureDeviceActionViewModel", () => ({
  useSignatureDeviceActionViewModel: jest.fn(),
}));

jest.mock("../components/SignatureDeviceActionView", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    SignatureDeviceActionView: (props: unknown) => {
      mockSignatureDeviceActionView(props);
      return React.createElement(View, { testID: "send-signature-device-action-step" });
    },
  };
});

function buildViewModel(overrides: Partial<SignatureViewModel> = {}): SignatureViewModel {
  return {
    account: mockAccount,
    parentAccount: mockParentAccount,
    transaction: mockTransaction,
    request: mockRequest,
    deviceInitializationInput: mockDeviceInitializationInput,
    signatureIntent: mockSignatureIntent,
    intentExtraProps: { sponsoredTransfer: false },
    isSigningCompleted: false,
    isSettlingTransfer: false,
    onExecutorStateChanged: jest.fn(),
    onIntentJobStateChanged: jest.fn(),
    onIntentJobComplete: jest.fn(),
    onIntentJobError: jest.fn(),
    onUserCancel: jest.fn(),
    ...overrides,
  };
}

function buildDeviceActionViewModel(
  overrides: Partial<SignatureDeviceActionViewModel> = {},
): SignatureDeviceActionViewModel {
  return {
    account: mockAccount,
    parentAccount: mockParentAccount,
    transaction: mockTransaction,
    request: mockRequest,
    action: {
      useHook: jest.fn(),
      mapResult: jest.fn(),
    } as unknown as SignatureDeviceActionViewModel["action"],
    selectedDevice: null,
    setSelectedDevice: jest.fn(),
    onDeviceActionResultCompleted: jest.fn(),
    onSignatureError: jest.fn(),
    onUserCancel: jest.fn(),
    ...overrides,
  };
}

describe("SignatureScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSponsoredPhase = "IDLE";
    jest.mocked(useFeature).mockReturnValue({ enabled: false });
    jest
      .mocked(UseSignatureViewModelModule.useSignatureViewModel)
      .mockReturnValue(buildViewModel());
    jest
      .mocked(UseSignatureDeviceActionViewModelModule.useSignatureDeviceActionViewModel)
      .mockReturnValue(buildDeviceActionViewModel());
  });

  describe("when required flow data is missing", () => {
    it("should render nothing when account is missing", () => {
      jest
        .mocked(UseSignatureViewModelModule.useSignatureViewModel)
        .mockReturnValue(buildViewModel({ account: null }));
      render(<SignatureScreen />);
      expect(screen.queryByTestId("send-signature-step")).toBeNull();
    });

    it("should render nothing when transaction is missing", () => {
      jest
        .mocked(UseSignatureViewModelModule.useSignatureViewModel)
        .mockReturnValue(buildViewModel({ transaction: null }));
      render(<SignatureScreen />);
      expect(screen.queryByTestId("send-signature-step")).toBeNull();
    });

    it("should render nothing when device initialization input is missing", () => {
      jest
        .mocked(UseSignatureViewModelModule.useSignatureViewModel)
        .mockReturnValue(buildViewModel({ deviceInitializationInput: null }));
      render(<SignatureScreen />);
      expect(screen.queryByTestId("send-signature-step")).toBeNull();
    });

    it("should render nothing when signature intent is missing", () => {
      jest
        .mocked(UseSignatureViewModelModule.useSignatureViewModel)
        .mockReturnValue(buildViewModel({ signatureIntent: null }));
      render(<SignatureScreen />);
      expect(screen.queryByTestId("send-signature-step")).toBeNull();
    });
  });

  it("should render DeviceIntentExecutor when useDeviceActionSignatureSend is disabled", () => {
    const viewModel = buildViewModel();
    jest.mocked(UseSignatureViewModelModule.useSignatureViewModel).mockReturnValue(viewModel);

    render(<SignatureScreen />);

    expect(useFeature).toHaveBeenCalledWith("useDeviceActionSignatureSend");
    expect(screen.getByTestId("send-signature-step")).toBeOnTheScreen();
    expect(mockSignatureDeviceActionView).not.toHaveBeenCalled();
    expect(mockDeviceIntentExecutor).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: true,
        sourceFlow: "send",
        deviceConnectionParams: { acceptedDeviceModelIds: [] },
        deviceInitializationInput: viewModel.deviceInitializationInput,
        intent: viewModel.signatureIntent,
        intentComponentExtraProps: viewModel.intentExtraProps,
        onExecutorStateChanged: viewModel.onExecutorStateChanged,
        onIntentJobStateChanged: viewModel.onIntentJobStateChanged,
        onIntentJobComplete: viewModel.onIntentJobComplete,
        onIntentJobError: viewModel.onIntentJobError,
        onUserCancel: viewModel.onUserCancel,
      }),
    );
  });

  it("should render DeviceAction screen when useDeviceActionSignatureSend is enabled", () => {
    const viewModel = buildDeviceActionViewModel();
    jest.mocked(useFeature).mockReturnValue({ enabled: true });
    jest
      .mocked(UseSignatureDeviceActionViewModelModule.useSignatureDeviceActionViewModel)
      .mockReturnValue(viewModel);

    render(<SignatureScreen />);

    expect(useFeature).toHaveBeenCalledWith("useDeviceActionSignatureSend");
    expect(screen.getByTestId("send-signature-device-action-step")).toBeOnTheScreen();
    expect(mockDeviceIntentExecutor).not.toHaveBeenCalled();
    expect(mockSignatureDeviceActionView).toHaveBeenCalledWith(
      expect.objectContaining({
        account: viewModel.account,
        parentAccount: viewModel.parentAccount,
        request: viewModel.request,
        action: viewModel.action,
        selectedDevice: viewModel.selectedDevice,
        setSelectedDevice: viewModel.setSelectedDevice,
        onDeviceActionResultCompleted: viewModel.onDeviceActionResultCompleted,
        onSignatureError: viewModel.onSignatureError,
        onUserCancel: viewModel.onUserCancel,
      }),
    );
  });

  // Only the executor path reports the transfer's outcome to the sponsored orchestration.
  it("should keep a sponsored transfer on DeviceIntentExecutor even with the flag on", () => {
    mockSponsoredPhase = "TRANSFER";
    jest.mocked(useFeature).mockReturnValue({ enabled: true });
    jest
      .mocked(UseSignatureViewModelModule.useSignatureViewModel)
      .mockReturnValue(buildViewModel());

    render(<SignatureScreen />);

    expect(screen.getByTestId("send-signature-step")).toBeOnTheScreen();
    expect(mockSignatureDeviceActionView).not.toHaveBeenCalled();
  });

  it("should show a loader that Android back can't leave, without the device, once a transfer is signed", () => {
    const onBackPress = jest.spyOn(BackHandler, "addEventListener");
    mockSponsoredPhase = "TRANSFER";
    jest
      .mocked(UseSignatureViewModelModule.useSignatureViewModel)
      .mockReturnValue(buildViewModel({ isSettlingTransfer: true }));

    render(<SignatureScreen />);

    expect(screen.getByTestId("send-signature-loading")).toBeOnTheScreen();
    expect(onBackPress).toHaveBeenCalledWith("hardwareBackPress", expect.any(Function));
    const [, goBack] = onBackPress.mock.calls[0];
    expect(goBack({ type: "hardwareBackPress", timeStamp: 0 })).toBe(true);
    expect(mockDeviceIntentExecutor).not.toHaveBeenCalled();
  });
});
