import React from "react";
import { Text } from "react-native";
import { setEnv } from "@shared/env";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { createKeyRingClient } from "@features/platform-key-ring";
import { mockKeyRingMemberKeyRecord } from "@domain/entity-key-ring/schema.mock";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useAddMember } from "../useAddMember";
import { SceneKind } from "../useFollowInstructionDrawer";

const mockActivate = jest.fn();

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  createKeyRingClient: jest.fn(() =>
    jest
      .requireActual("@features/platform-key-ring/testing")
      .fakeKeyRingClient({ activate: (...args: unknown[]) => mockActivate(...args) }),
  ),
}));

jest.mock("../useDestroyTrustchain", () => ({
  useDestroyTrustchain: () => ({
    deleteMutation: { isPending: false, error: null, mutateAsync: jest.fn() },
  }),
}));

const mockNavigation = { navigate: jest.fn(), getParent: () => ({ goBack: jest.fn() }) };

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => mockNavigation,
  useRoute: () => ({ params: undefined }),
}));

const DEVICE = {
  deviceId: "device-id",
  deviceName: "Stax",
  modelId: DeviceModelId.stax,
  wired: false,
} as Device;

function ActivationHarness() {
  const { scene } = useAddMember({ device: DEVICE });
  return <Text testID="scene-kind">{SceneKind[scene.kind]}</Text>;
}

describe("the key ring client of a pending activation", () => {
  afterEach(() => {
    setEnv("USER_ID", "");
  });

  it("should stay the same and not run the activation again when the instance name changes", async () => {
    mockActivate.mockReturnValue(new Promise(() => undefined));
    const { rerender } = render(<ActivationHarness />, {
      overrideInitialState: withFlagOverrides(
        {
          llmWalletSync: {
            enabled: true,
            params: { environment: "STAGING", watchConfig: {}, learnMoreLink: "" },
          },
        },
        state => ({
          ...state,
          settings: { ...state.settings, hasCompletedOnboarding: true },
          trustchain: { ...state.trustchain, memberCredentials: mockKeyRingMemberKeyRecord() },
        }),
      ),
    });
    await jest.advanceTimersByTimeAsync(0);
    expect(mockActivate).toHaveBeenCalledTimes(1);
    const instanceName = jest.mocked(createKeyRingClient).mock.lastCall?.[0].instanceName;

    // The user id the instance name ends with is known only once the app has read it.
    setEnv("USER_ID", "8f2e1c7a-0000-4000-8000-000000000000");
    rerender(<ActivationHarness />);
    await jest.advanceTimersByTimeAsync(0);

    expect(createKeyRingClient).toHaveBeenCalledTimes(1);
    expect(jest.mocked(createKeyRingClient).mock.lastCall?.[0].instanceName).toBe(instanceName);
    expect(mockActivate).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("scene-kind").props.children).toBe("Loader");
  });
});
