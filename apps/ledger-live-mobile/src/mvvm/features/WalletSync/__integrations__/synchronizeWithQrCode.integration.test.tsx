import React from "react";
import { StyleSheet } from "react-native";
import { render, screen, act, within, withFlagOverrides } from "@tests/test-renderer";
import { TestButtonPage } from "LLM/features/Accounts/__integrations__/shared";
import {
  activationSheet,
  INITIAL_TEST,
  LEGACY_DRAWER,
  WalletSyncSettingsNavigator,
} from "./shared";
import type { KeyRingClientConfig } from "@features/platform-key-ring";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { Code } from "react-native-vision-camera";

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

const joinedTrustchain = mockKeyRingTreeRecord({
  rootId: KeyRingTreeIdSchema.parse("joined-root-id"),
});
const joinedTree = keyRingTreeUpdateFixture(joinedTrustchain);

const mockHostPairing = jest.fn();
const mockJoinPairing = jest.fn();

jest.mock("@features/platform-key-ring", () => {
  const actual = jest.requireActual("@features/platform-key-ring");
  return {
    ...actual,
    // The client is a class instance: override its pairing methods on the instance itself.
    createKeyRingClient: (config: KeyRingClientConfig) =>
      Object.assign(actual.createKeyRingClient(config), {
        acceptMembershipRequest: mockHostPairing,
        requestMembership: mockJoinPairing,
      }),
  };
});

jest.useFakeTimers();

describe("SynchronizeWithQrCode", () => {
  it("Should render the host QR code once the Ledger Sync url is received", async () => {
    mockHostPairing.mockImplementation((_session, { onDisplayQRCode }) => {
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
    mockJoinPairing.mockImplementation((_session, { onRequestPairingCode }) => {
      requestQRCodeInput = onRequestPairingCode;
      return mockPromiseQRCodeCandidate;
    });

    const { user, store } = render(<WalletSyncSettingsNavigator />, {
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
        resolveQRCodeFlowPromise(joinedTree);
      }
    }

    expect(await screen.findByText("We are updating the synched instances...")).toBeDefined();
    //Simulate the sync process
    await act(() => {
      jest.advanceTimersByTime(3 * 1000);
    });
    expect(await screen.findByText("Sync successful")).toBeDefined();
    expect(store.getState().trustchain.trustchain).toEqual(joinedTrustchain);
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

async function openAddAccountQrCodeStep(): Promise<User> {
  const { user } = render(<TestButtonPage />, { overrideInitialState: withLedgerSyncDie(true) });
  await user.press(await screen.findByText(/add asset/i));
  await user.press(await screen.findByTestId("add-accounts-modal-wallet-sync-button"));
  await user.press(await screen.findByText(/scan qr code/i));
  return user;
}

function pressShowQrTab(user: User) {
  const [tabAboveTheInstructions] = screen.getAllByText(/show qr/i);
  return user.press(tabAboveTheInstructions);
}

async function showCodeToOtherApp(user: User) {
  mockHostPairing.mockImplementation((_session, { onDisplayDigits }) => {
    onDisplayDigits("123");
    return new Promise<never>(() => {});
  });
  await pressShowQrTab(user);
  await screen.findByTestId(SHOWN_CODE);
}

function requestCodeOnScan(sendCodeToOtherApp: (code: string) => void = jest.fn()) {
  mockJoinPairing.mockImplementation((_session, { onRequestPairingCode }) => {
    onRequestPairingCode({ digits: 3, connected: false }, sendCodeToOtherApp);
    return new Promise<never>(() => {});
  });
}

async function scanQrCodeOfOtherApp() {
  requestCodeOnScan();
  await act(() => {
    mockSimulateBarcodeScanned(MOCK_CODE);
  });
  await screen.findByTestId(CODE_INPUT);
}

describe("Ledger Sync code steps", () => {
  beforeEach(() => {
    mockHostPairing.mockReset();
    mockJoinPairing.mockReset();
  });

  const codeSteps: [string, string, (user: User) => Promise<void>][] = [
    ["code shown to the other app", SHOWN_CODE, showCodeToOtherApp],
    ["code typed from the other app", CODE_INPUT, scanQrCodeOfOtherApp],
  ];

  it.each(codeSteps)(
    "should let the Lumen sheet take its height from the %s, with room under it, when the flag is on",
    async (_, codeStep, reachCodeStep) => {
      const user = await openActivationQrCodeStep(true);

      await reachCodeStep(user);

      const sheetBody = screen.getByTestId("wallet-sync-activation-sheet-content-body");
      const code = within(sheetBody).getByTestId(codeStep);
      const codeStyle = StyleSheet.flatten(code.props.style);
      expect(code).toBeVisible();
      expect(codeStyle.height).toBeUndefined();
      expect(codeStyle.paddingBottom).toBe(24);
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
      const user = await openAddAccountQrCodeStep();

      await reachCodeStep(user);

      expect(screen.getByTestId(LEGACY_DRAWER)).toBeOnTheScreen();
      expect(screen.getByTestId(codeStep)).toHaveStyle({
        height: "100%",
        justifyContent: "center",
      });
    },
  );

  it("should keep the content drag of the Lumen sheet off from the scan to the code input, so the sheet does not remount the flow", async () => {
    await openActivationQrCodeStep(true);
    expect(activationSheet()?.props.enableContentPanningGesture).toBe(false);

    await scanQrCodeOfOtherApp();

    expect(activationSheet()?.props.enableContentPanningGesture).toBe(false);
  });

  it("should send the code typed in the Lumen sheet after the scan to the other app when the flag is on", async () => {
    const sendCodeToOtherApp = jest.fn();
    requestCodeOnScan(sendCodeToOtherApp);
    const user = await openActivationQrCodeStep(true);

    await act(() => {
      mockSimulateBarcodeScanned(MOCK_CODE);
    });
    const inputs = within(await screen.findByTestId(CODE_INPUT)).getAllByDisplayValue("");
    await user.type(inputs[0], "1");
    await user.type(inputs[1], "2");
    await user.type(inputs[2], "3");

    expect(sendCodeToOtherApp).toHaveBeenCalledWith("123");
  });
});
