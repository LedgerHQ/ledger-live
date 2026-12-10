import React from "react";
import { StyleSheet } from "react-native";
import { render, screen, act, within, withFlagOverrides } from "@tests/test-renderer";
import { INITIAL_TEST, LEGACY_DRAWER, WalletSyncSettingsNavigator } from "./shared";
import {
  createQRCodeCandidateInstance,
  createQRCodeHostInstance,
} from "@ledgerhq/ledger-key-ring-protocol/qrcode/index";
import { Code } from "react-native-vision-camera";
import { TestButtonPage } from "LLM/features/Accounts/__integrations__/shared";

import { mockSimulateBarcodeScanned } from "@tests/jest-setup";

const MOCK_CODE: Code = {
  value: "mock-qr-code-data",
  type: "qr",
  frame: {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  },
};

jest.mock("@ledgerhq/ledger-key-ring-protocol/qrcode/index", () => ({
  createQRCodeCandidateInstance: jest.fn(),
  createQRCodeHostInstance: jest.fn(),
}));

jest.useFakeTimers();

describe("SynchronizeWithQrCode", () => {
  it("Should render the host QR code once the Ledger Sync url is received", async () => {
    (createQRCodeHostInstance as jest.Mock).mockImplementation(({ onDisplayQRCode }) => {
      onDisplayQRCode("wss://trustchain.api.live.ledger.com/v1/qr?host=02abc");
      return new Promise(() => {});
    });

    const { user } = render(<WalletSyncSettingsNavigator />, {
      overrideInitialState: INITIAL_TEST,
    });
    await user.press(await screen.findByText(/ledger sync/i));
    await user.press(await screen.findByText(/I already turned it on/i));
    await user.press(await screen.findByText(/scan qr code/i));
    await user.press(screen.queryAllByText(/show qr/i)[0]);

    expect(await screen.findByTestId("ws-qr-code")).toBeVisible();
  });

  it("Should display the QR code when 'show qr' toggle is pressed and add a new member through the flow", async () => {
    let resolveQRCodeFlowPromise: unknown = null;
    let requestQRCodeInput: unknown = null;
    let pinCodeSet = false;
    const mockPromiseQRCodeCandidate = new Promise(resolve => {
      resolveQRCodeFlowPromise = resolve;
    });
    (createQRCodeCandidateInstance as jest.Mock).mockImplementation(({ onRequestQRCodeInput }) => {
      requestQRCodeInput = onRequestQRCodeInput;
      return mockPromiseQRCodeCandidate;
    });

    const { user } = render(<WalletSyncSettingsNavigator />, {
      overrideInitialState: INITIAL_TEST,
    });
    await user.press(await screen.findByText(/ledger sync/i));
    await user.press(await screen.findByText(/I already turned it on/i));
    await user.press(await screen.findByText(/scan qr code/i));

    // First verify Show QR tab works
    await user.press(screen.queryAllByText(/show qr/i)[0]);
    expect(screen.getByTestId("ws-qr-code-displayed")).toBeVisible();

    // Switch to Scan tab to enable camera scanning
    await user.press(screen.queryAllByText(/scan/i)[0]);

    await act(() => {
      mockSimulateBarcodeScanned(MOCK_CODE);
    });

    // Call programmatically the requestQRCodeInput function to display the pin code input
    await act(() => {
      if (typeof requestQRCodeInput === "function") {
        requestQRCodeInput({ digits: 3 }, (code: string) => {
          if (code === "123") {
            pinCodeSet = true;
          }
        });
      }
    });

    expect(await screen.findByText("Enter Ledger Sync code")).toBeDefined();
    const inputs = screen.getAllByDisplayValue("");
    await user.type(inputs[0], "1");
    await user.type(inputs[1], "2");
    await user.type(inputs[2], "3");

    // Resolve the QR code flow promise only if pin code is set
    if (pinCodeSet) {
      if (typeof resolveQRCodeFlowPromise === "function") {
        resolveQRCodeFlowPromise({ member: { name: "test" } });
      }
    }

    expect(await screen.findByText("We are updating the synched instances...")).toBeDefined();
    //Simulate the sync process
    await act(() => {
      jest.advanceTimersByTime(3 * 1000);
    });
    expect(await screen.findByText("Sync successful")).toBeDefined();
  });
});

type User = ReturnType<typeof render>["user"];

const SHOWN_CODE = "ws-pin-code-display";
const CODE_INPUT = "ws-pin-code-input";

function withLedgerSyncDie(enabled: boolean) {
  return withFlagOverrides({ lwmLedgerSyncDie: { enabled } }, INITIAL_TEST);
}

async function openActivationQrCodeStep(isLedgerSyncDieEnabled: boolean): Promise<User> {
  const { user } = render(<WalletSyncSettingsNavigator />, {
    overrideInitialState: withLedgerSyncDie(isLedgerSyncDieEnabled),
  });
  await user.press(await screen.findByTestId("wallet-sync-button"));
  await user.press(await screen.findByText(/I already turned it on/i));
  await user.press(await screen.findByText(/scan qr code/i));
  return user;
}

async function showCodeToOtherApp(user: User) {
  jest.mocked(createQRCodeHostInstance).mockImplementation(({ onDisplayDigits }) => {
    onDisplayDigits("123");
    return new Promise<never>(() => {});
  });
  await user.press(screen.getAllByText(/show qr/i)[0]);
  await screen.findByTestId(SHOWN_CODE);
}

async function scanQrCodeOfOtherApp() {
  jest.mocked(createQRCodeCandidateInstance).mockImplementation(({ onRequestQRCodeInput }) => {
    onRequestQRCodeInput({ digits: 3, connected: false }, () => {});
    return new Promise<never>(() => {});
  });
  await act(() => {
    mockSimulateBarcodeScanned(MOCK_CODE);
  });
  await screen.findByTestId(CODE_INPUT);
}

describe("Ledger Sync code step layout", () => {
  beforeEach(() => {
    jest.mocked(createQRCodeHostInstance).mockReset();
    jest.mocked(createQRCodeCandidateInstance).mockReset();
  });

  const codeSteps: [string, string, (user: User) => Promise<void>][] = [
    ["code shown to the other app", SHOWN_CODE, showCodeToOtherApp],
    ["code typed from the other app", CODE_INPUT, scanQrCodeOfOtherApp],
  ];

  it.each(codeSteps)(
    "should let the Lumen sheet take its height from the %s when the flag is on",
    async (_, codeStep, reachCodeStep) => {
      const user = await openActivationQrCodeStep(true);

      await reachCodeStep(user);

      const sheetBody = screen.getByTestId("wallet-sync-activation-sheet-content-body");
      const code = within(sheetBody).getByTestId(codeStep);
      const codeStyle = StyleSheet.flatten(code.props.style);
      expect(code).toBeVisible();
      expect(codeStyle.height).toBeUndefined();
      expect(codeStyle.minHeight).toBeUndefined();
    },
  );

  it.each(codeSteps)(
    "should center the %s in the full height of the legacy drawer when the flag is off",
    async (_, codeStep, reachCodeStep) => {
      const user = await openActivationQrCodeStep(false);

      await reachCodeStep(user);

      expect(screen.getByTestId(LEGACY_DRAWER)).toBeOnTheScreen();
      expect(screen.getByTestId(codeStep)).toHaveStyle({
        height: "100%",
        justifyContent: "center",
      });
    },
  );

  it.each(codeSteps)(
    "should center the %s in the full height of the Add account drawer when the flag is on",
    async (_, codeStep, reachCodeStep) => {
      const { user } = render(<TestButtonPage />, {
        overrideInitialState: withLedgerSyncDie(true),
      });
      await user.press(await screen.findByText(/add asset/i));
      await user.press(await screen.findByTestId("add-accounts-modal-wallet-sync-button"));
      await user.press(await screen.findByText(/scan qr code/i));

      await reachCodeStep(user);

      expect(screen.getByTestId(LEGACY_DRAWER)).toBeOnTheScreen();
      expect(screen.getByTestId(codeStep)).toHaveStyle({
        height: "100%",
        justifyContent: "center",
      });
    },
  );
});

type MockedSheetModal = typeof React.Component<{ enableContentPanningGesture?: boolean }>;
const DraggableContent = ({ children }: Readonly<{ children: React.ReactNode }>) => <>{children}</>;
const StaticContent = ({ children }: Readonly<{ children: React.ReactNode }>) => <>{children}</>;

function remountSheetContentWhenItsPanToggles() {
  const { BottomSheetModal } = jest.requireMock<{ BottomSheetModal: MockedSheetModal }>(
    "@gorhom/bottom-sheet",
  );
  const renderContent = BottomSheetModal.prototype.render;
  return jest.spyOn(BottomSheetModal.prototype, "render").mockImplementation(function (
    this: InstanceType<MockedSheetModal>,
  ) {
    const Content =
      this.props.enableContentPanningGesture === false ? StaticContent : DraggableContent;
    return <Content>{renderContent.call(this)}</Content>;
  });
}

describe("Ledger Sync code typed from the other app", () => {
  let sheetRender: jest.SpyInstance | undefined;
  afterEach(() => sheetRender?.mockRestore());

  it("should send the code typed after the sheet remounted its content on the scan, when the flag is on", async () => {
    sheetRender = remountSheetContentWhenItsPanToggles();
    let requestCode: Parameters<typeof createQRCodeCandidateInstance>[0]["onRequestQRCodeInput"];
    jest.mocked(createQRCodeCandidateInstance).mockImplementation(({ onRequestQRCodeInput }) => {
      requestCode = onRequestQRCodeInput;
      return new Promise<never>(() => {});
    });
    const sendCodeToOtherApp = jest.fn();
    const user = await openActivationQrCodeStep(true);

    await act(() => {
      mockSimulateBarcodeScanned(MOCK_CODE);
    });
    await act(() => {
      requestCode?.({ digits: 3, connected: false }, sendCodeToOtherApp);
    });
    const inputs = within(await screen.findByTestId(CODE_INPUT)).getAllByDisplayValue("");
    await user.type(inputs[0], "1");
    await user.type(inputs[1], "2");
    await user.type(inputs[2], "3");

    expect(sendCodeToOtherApp).toHaveBeenCalledWith("123");
  });
});
