import React from "react";
import { render, screen, act } from "@tests/test-renderer";
import { INITIAL_TEST, WalletSyncSettingsNavigator } from "./shared";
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
