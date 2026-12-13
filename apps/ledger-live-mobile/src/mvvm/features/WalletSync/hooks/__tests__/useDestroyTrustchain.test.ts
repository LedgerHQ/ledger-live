import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import type { KeyRingClient, KeyRingStream } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { act, renderHook } from "@tests/test-renderer";
import { setLedgerSyncActivateStep } from "~/actions/walletSync";
import { activateDrawerStepSelector } from "~/reducers/walletSync";
import { Steps } from "../../types/Activation";
import { useDestroyTrustchain } from "../useDestroyTrustchain";

const stream: KeyRingStream = {
  ref: { treeId: KeyRingTreeIdSchema.parse("tree"), streamPath: "m/0'/16'/0'" },
  withAuth: jest.fn(),
  encrypt: jest.fn(),
  decrypt: jest.fn(),
};
const cloudSyncDestroy = jest.fn();
let client: KeyRingClient;

jest.mock("../useKeyRingClient", () => ({ useKeyRingClient: () => client }));
jest.mock("../useWatchWalletSync", () => ({
  useCloudSyncSDK: () => ({ destroy: cloudSyncDestroy }),
}));

describe("useDestroyTrustchain", () => {
  beforeEach(() => {
    cloudSyncDestroy.mockReset().mockResolvedValue(undefined);
    client = fakeKeyRingClient({
      getStream: () => stream,
      destroy: jest.fn(async () => ({ treeDestroyed: true })),
    });
  });

  it("should reset the key ring and send the activation drawer back to its first step", async () => {
    const { result, store } = renderHook(() => useDestroyTrustchain(), {
      overrideInitialState: state => ({ ...state, trustchain: mockKeyRingState() }),
    });
    store.dispatch(setLedgerSyncActivateStep(Steps.PinDisplay));

    await act(() => result.current.deleteMutation.mutateAsync());

    expect(store.getState().trustchain.trustchain).toBeNull();
    expect(activateDrawerStepSelector(store.getState())).toBe(Steps.Activation);
  });
});
