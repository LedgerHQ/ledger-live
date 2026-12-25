import React from "react";
import { Text } from "react-native";
import { render, screen, waitFor } from "@tests/test-renderer";
import { KeyRingMemberSchema, toKeyRingError } from "@features/platform-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useRemoveMember } from "../useRemoveMember";
import { SceneKind } from "../useFollowInstructionDrawer";

const mockRemoveMember = jest.fn();

// Any other client call, such as a restore, throws.
jest.mock("../useKeyRingClient", () => {
  const client = jest
    .requireActual("@features/platform-key-ring/testing")
    .fakeKeyRingClient({ removeMember: (...args: unknown[]) => mockRemoveMember(...args) });
  return { useKeyRingClient: () => client };
});

jest.mock("../useDestroyTrustchain", () => ({
  useDestroyTrustchain: () => ({
    deleteMutation: { isPending: false, error: null, mutateAsync: jest.fn() },
  }),
}));

const mockNavigation = { navigate: jest.fn() };

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => mockNavigation,
}));

const DEVICE = {
  deviceId: "device-id",
  deviceName: "Stax",
  modelId: DeviceModelId.stax,
  wired: false,
} as Device;
const MEMBER = KeyRingMemberSchema.parse({ id: "2", name: "macOS" });

function RemovalHarness() {
  const { scene } = useRemoveMember({ device: DEVICE, member: MEMBER });
  return <Text testID="scene-kind">{SceneKind[scene.kind]}</Text>;
}

describe("useRemoveMember", () => {
  it("should show the key error on not-allowed, without a restore or a second removal", async () => {
    const notAllowed = new Error("TrustchainNotAllowed");
    notAllowed.name = "TrustchainNotAllowed";
    mockRemoveMember.mockRejectedValue(toKeyRingError(notAllowed));

    render(<RemovalHarness />, {
      overrideInitialState: state => ({ ...state, trustchain: mockKeyRingState() }),
    });
    await waitFor(() => expect(screen.getByTestId("scene-kind").props.children).toBe("KeyError"));
    expect(mockRemoveMember).toHaveBeenCalledTimes(1);
    expect(mockNavigation.navigate).not.toHaveBeenCalled();
  });
});
