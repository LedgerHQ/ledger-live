import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import type { KeyRingClient, KeyRingStream } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { act, renderHook, waitFor } from "tests/testSetup";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { useDestroyTrustchain } from "../hooks/useDestroyTrustchain";

const calls: string[] = [];
const stream: KeyRingStream = {
  ref: { treeId: KeyRingTreeIdSchema.parse("tree"), streamPath: "m/0'/16'/0'" },
  withAuth: jest.fn(),
  encrypt: jest.fn(),
  decrypt: jest.fn(),
};
const cloudSyncDestroy = jest.fn();
let client: KeyRingClient;

jest.mock("../hooks/useKeyRingClient", () => ({ useKeyRingClient: () => client }));
jest.mock("../hooks/useWatchWalletSync", () => ({
  useCloudSyncSDK: () => ({ destroy: cloudSyncDestroy }),
}));

function renderDestroy() {
  const state = mockKeyRingState();
  const view = renderHook(() => useDestroyTrustchain(), { initialState: { trustchain: state } });
  return { ...view, state };
}

describe("useDestroyTrustchain", () => {
  beforeEach(() => {
    calls.length = 0;
    cloudSyncDestroy.mockReset().mockImplementation(async () => void calls.push("cloud-sync"));
    client = fakeKeyRingClient({
      getStream: () => stream,
      destroy: jest.fn(async () => {
        calls.push("key-ring");
        return { treeDestroyed: true };
      }),
    });
  });

  it("should delete the Cloud Sync data, leave the key tree, then reset the state", async () => {
    const { result, store, state } = renderDestroy();

    await act(async () => {
      await result.current.deleteMutation.mutateAsync();
    });

    expect(calls).toEqual(["cloud-sync", "key-ring"]);
    expect(cloudSyncDestroy).toHaveBeenCalledWith(stream, {
      shouldSaveDeletion: expect.any(Function),
    });
    expect(store.getState().trustchain.trustchain).toBeNull();
    expect(store.getState().trustchain.memberCredentials).not.toEqual(state.memberCredentials);
    expect(store.getState().walletSync.step).toBe(Step.BackupDeleted);
    expect(store.getState().walletSync.flow).toBe(Flow.ManageBackup);
  });

  it("should keep the key ring untouched when the Cloud Sync deletion fails", async () => {
    cloudSyncDestroy.mockRejectedValue(new Error("cloud sync down"));
    const { result, store, state } = renderDestroy();

    await act(async () => {
      await result.current.deleteMutation.mutateAsync().catch(() => undefined);
    });

    expect(client.destroy).not.toHaveBeenCalled();
    await waitFor(() => expect(store.getState().walletSync.step).toBe(Step.BackupDeletionError));
    expect(store.getState().trustchain).toEqual(state);
  });
});
