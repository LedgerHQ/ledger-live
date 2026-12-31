import React from "react";
import { Text } from "react-native";
import { setEnv } from "@shared/env";
import { importState } from "@shared/feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { act, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { createKeyRingClient, KeyRingMemberSchema } from "@features/platform-key-ring";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import {
  mockKeyRingMemberKeyRecord,
  mockKeyRingTreeRecord,
} from "@domain/entity-key-ring/schema.mock";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { State } from "~/reducers/types";
import { ScreenName } from "~/const";
import { useAddMember } from "../useAddMember";
import { useRemoveMember } from "../useRemoveMember";
import { SceneKind } from "../useFollowInstructionDrawer";

// Each call receives the API base URL of the client it ran on.
const mockActivate = jest.fn();
const mockRemoveMember = jest.fn();

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  createKeyRingClient: jest.fn(({ apiBaseUrl }: { apiBaseUrl: string }) =>
    jest.requireActual("@features/platform-key-ring/testing").fakeKeyRingClient({
      activate: (...args: unknown[]) => mockActivate(apiBaseUrl, ...args),
      removeMember: (...args: unknown[]) => mockRemoveMember(apiBaseUrl, ...args),
    }),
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

const PRODUCTION = getWalletSyncEnvironmentParams("PROD").trustchainApiBaseUrl;
const STAGING = getWalletSyncEnvironmentParams("STAGING").trustchainApiBaseUrl;
const DEVICE = {
  deviceId: "device-id",
  deviceName: "Stax",
  modelId: DeviceModelId.stax,
  wired: false,
} as Device;
const MEMBER = KeyRingMemberSchema.parse({ id: "2", name: "macOS" });
const TREE = keyRingTreeUpdateFixture(mockKeyRingTreeRecord());

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => {
    resolve = res;
  });
  return { promise, resolve };
}

function ActivationHarness() {
  const { scene, retry } = useAddMember({ device: DEVICE });
  return (
    <Text testID="scene-kind" onPress={retry}>
      {SceneKind[scene.kind]}
    </Text>
  );
}

function RemovalHarness() {
  const { scene } = useRemoveMember({ device: DEVICE, member: MEMBER });
  return <Text testID="scene-kind">{SceneKind[scene.kind]}</Text>;
}

function stateOf(trustchain: (state: State) => State["trustchain"]) {
  return withFlagOverrides(
    {
      llmWalletSync: {
        enabled: true,
        params: { environment: "PROD", watchConfig: {}, learnMoreLink: "" },
      },
    },
    state => ({
      ...state,
      settings: { ...state.settings, hasCompletedOnboarding: true },
      trustchain: trustchain(state),
    }),
  );
}

const MEMBER_KEY_ONLY = stateOf(state => ({
  ...state.trustchain,
  memberCredentials: mockKeyRingMemberKeyRecord(),
}));
const MEMBER_OF_A_TREE = stateOf(() => mockKeyRingState());

function switchToStaging(store: { getState: () => State; dispatch: (action: unknown) => unknown }) {
  act(() => {
    const featureFlags = store.getState().featureFlags;
    const walletSync = featureFlags.resolved.llmWalletSync;
    const params = { environment: "STAGING" as const, watchConfig: {}, learnMoreLink: "" };
    store.dispatch(
      importState({
        ...featureFlags,
        resolved: { ...featureFlags.resolved, llmWalletSync: { ...walletSync, params } },
      }),
    );
  });
}

function backendsOf(operation: jest.Mock) {
  return operation.mock.calls.map(([apiBaseUrl]) => apiBaseUrl);
}

describe("the key ring client of a pending operation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    setEnv("USER_ID", "");
  });

  it("should stay the same and not run the activation again when the instance name changes", async () => {
    mockActivate.mockReturnValue(new Promise(() => undefined));
    const { rerender } = render(<ActivationHarness />, { overrideInitialState: MEMBER_KEY_ONLY });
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

  it("should finish a pending activation on its client, without running it again, when a flag environment change rebuilds the client", async () => {
    const activation = deferred<unknown>();
    mockActivate.mockReturnValue(activation.promise);
    const { store } = render(<ActivationHarness />, { overrideInitialState: MEMBER_KEY_ONLY });
    await jest.advanceTimersByTimeAsync(0);

    switchToStaging(store);
    await jest.advanceTimersByTimeAsync(0);

    expect(jest.mocked(createKeyRingClient).mock.lastCall?.[0].apiBaseUrl).toBe(STAGING);
    expect(backendsOf(mockActivate)).toEqual([PRODUCTION]);

    activation.resolve({ outcome: "created", tree: TREE });
    await jest.advanceTimersByTimeAsync(0);

    expect(mockNavigation.navigate).toHaveBeenCalledWith(ScreenName.WalletSyncLoading, {
      created: true,
    });
    expect(backendsOf(mockActivate)).toEqual([PRODUCTION]);
  });

  it("should retry a failed activation on the rebuilt client", async () => {
    mockActivate.mockRejectedValueOnce(new Error("Activation failed"));
    mockActivate.mockReturnValue(new Promise(() => undefined));
    const { store, user } = render(<ActivationHarness />, {
      overrideInitialState: MEMBER_KEY_ONLY,
    });
    await waitFor(() =>
      expect(screen.getByTestId("scene-kind").props.children).toBe("GenericError"),
    );

    switchToStaging(store);
    await user.press(screen.getByTestId("scene-kind"));

    await waitFor(() => expect(backendsOf(mockActivate)).toEqual([PRODUCTION, STAGING]));
  });

  it("should not run a pending removal again when a flag environment change rebuilds the client", async () => {
    mockRemoveMember.mockReturnValue(new Promise(() => undefined));
    const { store } = render(<RemovalHarness />, { overrideInitialState: MEMBER_OF_A_TREE });
    await jest.advanceTimersByTimeAsync(0);

    switchToStaging(store);
    await jest.advanceTimersByTimeAsync(0);

    expect(jest.mocked(createKeyRingClient).mock.lastCall?.[0].apiBaseUrl).toBe(STAGING);
    expect(backendsOf(mockRemoveMember)).toEqual([PRODUCTION]);
  });
});
