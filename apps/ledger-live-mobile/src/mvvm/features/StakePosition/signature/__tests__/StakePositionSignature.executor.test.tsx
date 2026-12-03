import React from "react";
import { Subject } from "rxjs";
import { DeviceStatus } from "@ledgerhq/device-management-kit";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import type { Account, SignedOperation } from "@ledgerhq/types-live";
import { act, render, screen } from "@tests/test-renderer";
import { StakePositionSignature } from "../StakePositionSignature";
import type { StakePositionSignatureProps } from "../useStakePositionSignatureViewModel";

jest.mock("@ledgerhq/transaction-observability", () => ({
  ...jest.requireActual("@ledgerhq/transaction-observability"),
  emitTransactionEvent: jest.fn(),
}));

const mockSignedOperation = { signature: "signed", operation: { id: "op" } } as SignedOperation;
const mockSessionState = new Subject<{ deviceStatus: DeviceStatus }>();
const mockConnection = {
  dmk: { getDeviceSessionState: () => mockSessionState },
  sessionId: "session",
  connectedDevice: {},
  compatDeviceId: "device",
  compatDeviceName: "Lily's Ledger",
  compatDeviceWired: true,
} as unknown as DeviceConnectionResult;
const mockContext = {
  currentOsVersion: "1",
  osUpdateAvailable: false,
  currentAppName: "Solana",
  currentAppVersion: "1",
};

const mockDevice = {
  connect: undefined as (() => void) | undefined,
  openApp: undefined as (() => void) | undefined,
};
const mockJob = {
  runs: 0,
  teardowns: 0,
  sign: undefined as (() => void) | undefined,
};

jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  const RN = jest.requireActual<typeof import("react-native")>("react-native");
  const { DeviceIntentExecutor: BaseExecutor } = jest.requireActual<
    typeof import("@features/platform-device-intent/react")
  >("@features/platform-device-intent/react");

  type ExecutorProps = Omit<React.ComponentProps<typeof BaseExecutor>, "platformConfig">;

  const platformConfig: React.ComponentProps<typeof BaseExecutor>["platformConfig"] = {
    DeviceConnectionComponent: ({ onConnected }) => {
      useEffect(() => {
        mockDevice.connect = () => onConnected(mockConnection);
        return () => {
          mockDevice.connect = undefined;
        };
      }, [onConnected]);
      return <RN.Text>Looking for your device</RN.Text>;
    },
    DeviceContextInitializerComponent: ({ onContextInitialized }) => {
      useEffect(() => {
        mockDevice.openApp = () => onContextInitialized(mockContext);
        return () => {
          mockDevice.openApp = undefined;
        };
      }, [onContextInitialized]);
      return <RN.Text>Opening the Solana app</RN.Text>;
    },
    DeviceDisconnectedComponent: ({ onRetry }) => (
      <RN.Pressable accessibilityRole="button" onPress={onRetry}>
        <RN.Text>Reconnect</RN.Text>
      </RN.Pressable>
    ),
    IntentErrorComponent: () => <RN.Text>The intent failed</RN.Text>,
    InvalidOperationComponent: () => <RN.Text>Invalid operation</RN.Text>,
  };

  return {
    buildDeviceInitializationInput: jest.fn(() => Promise.resolve({ appName: "Solana" })),
    DeviceIntentExecutor: (props: ExecutorProps) => (
      <>
        <RN.Pressable accessibilityRole="button" onPress={props.onUserCancel}>
          <RN.Text>Leave the device step</RN.Text>
        </RN.Pressable>
        <BaseExecutor {...props} platformConfig={platformConfig} />
      </>
    ),
  };
});

jest.mock("../intentLWMDefinition", () => {
  const RN = jest.requireActual<typeof import("react-native")>("react-native");
  const { Observable } = jest.requireActual<typeof import("rxjs")>("rxjs");

  return {
    stakePositionSignatureIntentLWMDefinition: {
      label: "stake position signature of the test",
      requiresConnectedDevice: true,
      delegateDeviceLockStateHandlingToExecutor: false,
      component: () => <RN.Text>Confirm on your device</RN.Text>,
      job: ({ onResult }: { onResult: (signedOperation: SignedOperation) => void }) =>
        new Observable(subscriber => {
          mockJob.runs += 1;
          mockJob.sign = () => {
            onResult(mockSignedOperation);
            subscriber.complete();
          };
          return () => {
            mockJob.teardowns += 1;
          };
        }),
    },
  };
});

const ACCOUNT = {
  type: "Account",
  id: "solana-account",
  currency: { id: "solana", family: "solana", ticker: "SOL" },
} as unknown as Account;

function setup() {
  const props: StakePositionSignatureProps = {
    account: ACCOUNT,
    transaction: { family: "solana", mode: "undelegate" } as unknown as Transaction,
    status: { errors: {}, warnings: {} } as unknown as TransactionStatus,
    action: "deactivate",
    isOpen: true,
    onSigned: jest.fn(),
    onFailed: jest.fn(),
    onCancel: jest.fn(),
    onDismissed: jest.fn(),
  };
  const view = render(<StakePositionSignature {...props} />);
  const closeRequest = () => view.rerender(<StakePositionSignature {...props} isOpen={false} />);
  const leaveTheStep = () =>
    view.user.press(screen.getByRole("button", { name: "Leave the device step" }));
  return { ...view, props, closeRequest, leaveTheStep };
}

const connectTheDevice = () => act(() => mockDevice.connect?.());
const openTheApp = () => act(() => mockDevice.openApp?.());
const loseTheDevice = () =>
  act(() => mockSessionState.next({ deviceStatus: DeviceStatus.NOT_CONNECTED }));

describe("StakePositionSignature with the executor of the app", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockJob.runs = 0;
    mockJob.teardowns = 0;
    mockJob.sign = undefined;
  });

  describe.each([
    ["the request closes", ({ closeRequest }: ReturnType<typeof setup>) => closeRequest()],
    [
      "the user leaves the device step",
      ({ leaveTheStep }: ReturnType<typeof setup>) => leaveTheStep(),
    ],
  ])("when %s", (_case, endTheStep) => {
    it("should not run the intent when the device connects after it", async () => {
      const step = setup();
      await screen.findByText("Looking for your device");

      await endTheStep(step);
      connectTheDevice();
      openTheApp();

      expect(mockJob.runs).toBe(0);
    });

    it("should not run the intent when the app opens after it", async () => {
      const step = setup();
      await screen.findByText("Looking for your device");
      connectTheDevice();
      expect(screen.getByText("Opening the Solana app")).toBeVisible();

      await endTheStep(step);
      openTheApp();

      expect(mockJob.runs).toBe(0);
    });

    it("should not offer to reconnect when the device is lost before it", async () => {
      const step = setup();
      await screen.findByText("Looking for your device");
      connectTheDevice();
      openTheApp();
      loseTheDevice();
      expect(screen.getByRole("button", { name: "Reconnect" })).toBeVisible();

      await endTheStep(step);

      expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();
    });

    it("should stop the intent that runs, and show it while the sheet hides, and hand nothing over", async () => {
      const step = setup();
      await screen.findByText("Looking for your device");
      connectTheDevice();
      openTheApp();
      expect(mockJob.runs).toBe(1);

      await endTheStep(step);
      act(() => mockJob.sign?.());

      expect(mockJob.teardowns).toBe(1);
      expect(screen.getByText("Confirm on your device")).toBeVisible();
      expect(step.props.onSigned).not.toHaveBeenCalled();
    });
  });
});
