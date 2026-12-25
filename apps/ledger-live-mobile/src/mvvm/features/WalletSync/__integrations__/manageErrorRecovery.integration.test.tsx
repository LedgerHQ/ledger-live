import React from "react";
import { act, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import {
  commitKeyRingTree,
  KeyRingMemberSchema,
  KeyRingStreamRefSchema,
  toKeyRingError,
  type KeyRingClient,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { WalletSyncSettingsNavigator } from "./shared";

const mockKeyRing = {
  listMembers: jest.fn<ReturnType<KeyRingClient["listMembers"]>, []>(),
  stream: null as KeyRingStream | null,
};

jest.mock("../hooks/useKeyRingClient", () => {
  const { fakeKeyRingClient } = jest.requireActual("@features/platform-key-ring/testing");
  const client = fakeKeyRingClient({
    listMembers: () => mockKeyRing.listMembers(),
    getStream: () => mockKeyRing.stream,
    serviceStatus: async () => ({ name: "trustchain-backend-service", version: "1.7.2" }),
    invalidateAuth: () => undefined,
  });
  return { useKeyRingClient: () => client };
});

const KEY_RING_STATE = mockKeyRingState();
const MEMBERS = KeyRingMemberSchema.array().parse([
  { id: "currentInstance", name: "iPhone" },
  { id: "2", name: "macOS" },
]);
const ACTIVATION_INIT = /Turn on Ledger Sync for this phone?/i;
const MANAGE_KEY = "walletSync-manage-backup";

function v1Error(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

/** The error the client throws for a v1 failure: the v1 error mapped to its key ring error. */
function thrownByClient(name: string, message: string): Error {
  const error = v1Error(name, message);
  return toKeyRingError(error) ?? error;
}

function streamOf(streamPath: string): KeyRingStream {
  return {
    ref: KeyRingStreamRefSchema.parse({ treeId: KEY_RING_STATE.trustchain?.rootId, streamPath }),
    withAuth: jest.fn(),
    encrypt: jest.fn(),
    decrypt: jest.fn(),
  };
}

function renderSettings(trustchain = KEY_RING_STATE) {
  return render(<WalletSyncSettingsNavigator />, {
    overrideInitialState: withFlagOverrides(
      {
        llmWalletSync: {
          enabled: true,
          params: { environment: "STAGING", watchConfig: {}, learnMoreLink: "" },
        },
      },
      state => ({
        ...state,
        settings: { ...state.settings, readOnlyModeEnabled: false },
        trustchain,
      }),
    ),
  });
}

async function openManage() {
  const rendered = renderSettings();
  await rendered.user.press(await screen.findByText(/ledger sync/i));
  await waitFor(() => expect(mockKeyRing.listMembers).toHaveBeenCalled());
  return rendered;
}

describe("Manage, on a members failure", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockKeyRing.stream = null;
  });

  it.each([
    ["the client maps it", thrownByClient("TrustchainNotFound", "TrustchainNotFound")],
    ["it lost its prototype", v1Error("TrustchainNotFound", "TrustchainNotFound")],
  ])(
    "should keep Manage Key open on a named TrustchainNotFound when %s, and delete the sync from it",
    async (_, error) => {
      mockKeyRing.listMembers.mockRejectedValue(error);
      const { user, store } = await openManage();

      expect(await screen.findByText(error.message)).toBeVisible();
      expect(screen.getByTestId(MANAGE_KEY)).toBeEnabled();
      expect(screen.getByTestId("walletSync-synchronize")).toBeDisabled();

      await user.press(screen.getByTestId(MANAGE_KEY));
      await user.press(await screen.findByTestId("delete-trustchain"));

      expect(
        await screen.findByText(/Your Ledger Wallet apps are no longer synced/i),
      ).toBeVisible();
      expect(store.getState().trustchain.trustchain).toBeNull();
    },
  );

  it.each([
    ["a backend 4xx reporting a missing tree", "LedgerAPI4xx", "No such trustchain"],
    ["member-removed", "TrustchainEjected", "TrustchainEjected"],
    ["not-allowed", "TrustchainNotAllowed", "TrustchainNotAllowed"],
  ])("should reset Ledger Sync and go back to its activation on %s", async (_, name, message) => {
    mockKeyRing.listMembers.mockRejectedValue(thrownByClient(name, message));
    const { store } = await openManage();

    expect(await screen.findByText(ACTIVATION_INIT)).toBeVisible();
    expect(screen.queryByTestId(MANAGE_KEY)).toBeNull();
    expect(store.getState().trustchain.trustchain).toBeNull();
  });

  it.each([
    ["not-member", thrownByClient("LedgerAPI4xx", "Not a member of trustchain")],
    ["network", thrownByClient("NetworkDown", "NetworkDown")],
    ["an unrelated failure", new Error("Unexpected failure")],
  ])(
    "should stay on Manage with every option closed and the key tree kept on %s",
    async (_, error) => {
      mockKeyRing.listMembers.mockRejectedValue(error);
      const { user, store } = await openManage();

      expect(await screen.findByText(error.message)).toBeVisible();
      expect(screen.getByTestId(MANAGE_KEY)).toBeDisabled();
      expect(screen.getByTestId("walletSync-synchronize")).toBeDisabled();

      await user.press(screen.getByTestId(MANAGE_KEY));

      expect(screen.queryByTestId("delete-trustchain")).toBeNull();
      expect(screen.queryByText(ACTIVATION_INIT)).toBeNull();
      expect(store.getState().trustchain).toEqual(KEY_RING_STATE);
    },
  );

  it("should offer the activation from Settings, not Manage, to an instance with a member key and no key tree", async () => {
    const { user, store } = renderSettings(mockKeyRingState({ trustchain: null }));

    await user.press(await screen.findByText(/ledger sync/i));

    expect(await screen.findByText(ACTIVATION_INIT)).toBeVisible();
    expect(screen.queryByTestId(MANAGE_KEY)).toBeNull();
    expect(mockKeyRing.listMembers).not.toHaveBeenCalled();
    expect(store.getState().trustchain.memberCredentials).toEqual(KEY_RING_STATE.memberCredentials);
  });

  it("should fetch the members again after a key rotation", async () => {
    mockKeyRing.stream = streamOf("m/0'/16'/0'");
    mockKeyRing.listMembers.mockResolvedValue(MEMBERS);
    const { store } = await openManage();

    expect(await screen.findByText(/2 Ledger Wallet apps synched/i)).toBeVisible();
    expect(mockKeyRing.listMembers).toHaveBeenCalledTimes(1);

    mockKeyRing.stream = streamOf("m/0'/16'/1'");
    act(() => {
      store.dispatch(
        commitKeyRingTree(
          keyRingTreeUpdateFixture(mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" })),
        ),
      );
    });

    await waitFor(() => expect(mockKeyRing.listMembers).toHaveBeenCalledTimes(2));
  });
});
