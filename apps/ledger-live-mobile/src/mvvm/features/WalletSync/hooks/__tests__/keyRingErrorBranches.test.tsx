import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { track } from "@shared/analytics";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import {
  KeyRingPairingClosedError,
  selectKeyRingSession,
  toKeyRingError,
  type KeyRingClient,
} from "@features/platform-key-ring";
import { fakeKeyRingClient, keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { Options, Steps } from "../../types/Activation";
import { useOnTrustchainRefreshNeeded } from "../useOnTrustchainRefreshNeeded";
import { useQRCodeHost } from "../useQRCodeHost";
import { useSyncWithQrCode } from "../useSyncWithQrCode";

const mockSetCurrentStep = jest.fn();
let mockClient: KeyRingClient;
const mockResetKeyRingState = jest.fn(() => ({ type: "reset-key-ring-state" }));

jest.mock("../useCurrentStep", () => ({
  useCurrentStep: () => ({ currentStep: "QrCodeMethod", setCurrentStep: mockSetCurrentStep }),
}));

jest.mock("../useKeyRingClient", () => ({ useKeyRingClient: () => mockClient }));
jest.mock("../useInstanceName", () => ({ useInstanceName: () => "Phone" }));

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  resetKeyRingState: () => mockResetKeyRingState(),
}));

const TREE_ID = KeyRingTreeIdSchema.parse("the-tree");
const MEMBER_STATE = mockKeyRingState({
  trustchain: mockKeyRingTreeRecord({ rootId: TREE_ID }),
});

// The client wraps what the v1 protocol throws: the hooks only ever see the wrapped error.
function thrownByClient(name: string, message = name, extra: object = {}): Error {
  const v1Error = Object.assign(new Error(message), { name }, extra);
  const wrapped = toKeyRingError(v1Error);
  if (!wrapped) throw new Error(`${name} is not a key ring error`);
  return wrapped;
}

function withMemberState<S extends { trustchain: unknown }>(state: S): S {
  return { ...state, trustchain: MEMBER_STATE };
}

let queryClient: QueryClient;

function queryClientWrapper({ children }: { children?: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  jest.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
});

describe("useSyncWithQrCode", () => {
  const session = selectKeyRingSession({ trustchain: MEMBER_STATE });

  async function failWith(error: Error) {
    mockClient = fakeKeyRingClient({ requestMembership: () => Promise.reject(error) });
    const { result } = renderHook(() => useSyncWithQrCode(), {
      overrideInitialState: withMemberState,
    });
    await act(async () => {
      await result.current.handleStart("ledger://scanned", session);
    });
  }

  it.each([
    ["ScannedOldImportQrCode", Steps.ScannedOldImportQrCode],
    ["ScannedInvalidQrCode", Steps.ScannedInvalidQrCode],
    ["InvalidDigitsError", Steps.SyncError],
    ["QRCodeProtocolError", Steps.SyncError],
    ["NoTrustchainInitialized", Steps.UnbackedError],
    ["TrustchainAlreadyInitializedWithOtherSeed", Steps.BackedWithDifferentSeeds],
  ])("routes %s to its step", async (name, step) => {
    await failWith(thrownByClient(name));

    expect(mockSetCurrentStep).toHaveBeenCalledWith(step);
  });

  it("tells the instance is already backed when the already-member message is its tree id", async () => {
    await failWith(thrownByClient("TrustchainAlreadyInitialized", TREE_ID));

    expect(mockSetCurrentStep).toHaveBeenCalledWith(Steps.AlreadyBacked);
  });

  it("tells the instance is backed with other seeds when the message is another tree id", async () => {
    await failWith(thrownByClient("TrustchainAlreadyInitialized", "another-tree"));

    expect(mockSetCurrentStep).toHaveBeenCalledWith(Steps.BackedWithDifferentSeeds);
  });
});

describe("useQRCodeHost", () => {
  // A restart waits for the next QR code, as the real client does.
  async function hostFailingWith(error: Error) {
    const acceptMembershipRequest = jest
      .fn<Promise<never>, []>()
      .mockRejectedValueOnce(error)
      .mockReturnValue(new Promise(() => {}));
    mockClient = fakeKeyRingClient({ acceptMembershipRequest });
    renderHook(() => useQRCodeHost({ currentOption: Options.SHOW_QR }), {
      overrideInitialState: withMemberState,
      innerWrapper: queryClientWrapper,
    });
    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalled());
    return acceptMembershipRequest;
  }

  it.each([
    ["InvalidDigitsError", Steps.SyncError],
    ["QRCodeProtocolError", Steps.SyncError],
    ["NoTrustchainInitialized", Steps.UnbackedError],
  ])("routes %s to its step", async (name, step) => {
    await hostFailingWith(thrownByClient(name));

    await waitFor(() => expect(mockSetCurrentStep).toHaveBeenCalledWith(step));
  });

  it("shows a new QR code when the channel stayed open long enough", async () => {
    const closed = thrownByClient("QRCodeWSClosed", "closed", { time: 31_000 });
    expect(closed).toBeInstanceOf(KeyRingPairingClosedError);

    const acceptMembershipRequest = await hostFailingWith(closed);

    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalledTimes(2));
  });

  it("does not restart when the channel closed early", async () => {
    const acceptMembershipRequest = await hostFailingWith(
      thrownByClient("QRCodeWSClosed", "closed", { time: 1_000 }),
    );

    await act(async () => {});
    expect(acceptMembershipRequest).toHaveBeenCalledTimes(1);
  });
});

describe("useOnTrustchainRefreshNeeded", () => {
  const session = selectKeyRingSession({ trustchain: MEMBER_STATE });

  async function refreshFailingWith(error: Error) {
    mockClient = fakeKeyRingClient({ restore: () => Promise.reject(error) });
    const { result } = renderHook(() => useOnTrustchainRefreshNeeded(mockClient), {
      overrideInitialState: withMemberState,
    });
    await act(async () => {
      await result.current(session);
    });
  }

  it.each(["TrustchainEjected", "TrustchainNotAllowed"])(
    "resets the key ring state when %s comes from the client",
    async name => {
      await refreshFailingWith(thrownByClient(name));

      expect(mockResetKeyRingState).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith("ledgersync_deactivated");
    },
  );

  it("keeps the state on another failure", async () => {
    await refreshFailingWith(thrownByClient("NetworkDown"));

    expect(mockResetKeyRingState).not.toHaveBeenCalled();
  });

  describe("after the client was replaced by an environment switch", () => {
    function renderSwitchingRefresh(retiredRestore: KeyRingClient["restore"]) {
      let currentClient = fakeKeyRingClient({ restore: retiredRestore });
      const view = renderHook(() => useOnTrustchainRefreshNeeded(currentClient), {
        overrideInitialState: withMemberState,
      });
      const stateBefore = view.store.getState().trustchain;
      const pendingRefresh = view.result.current(session);
      currentClient = fakeKeyRingClient();
      view.rerender(undefined);
      return { ...view, stateBefore, pendingRefresh };
    }

    it("drops a late restored key tree from the old backend", async () => {
      let resolveRestore: (update: ReturnType<typeof keyRingTreeUpdateFixture>) => void = () => {};
      const { store, stateBefore, pendingRefresh } = renderSwitchingRefresh(
        () => new Promise(resolve => (resolveRestore = resolve)),
      );

      await act(async () => {
        resolveRestore(
          keyRingTreeUpdateFixture(
            mockKeyRingTreeRecord({ rootId: TREE_ID, applicationPath: "m/0'/16'/1'" }),
          ),
        );
        await pendingRefresh;
      });

      expect(store.getState().trustchain).toEqual(stateBefore);
    });

    it.each(["TrustchainEjected", "TrustchainNotAllowed"])(
      "keeps the state on a late %s from the old backend",
      async name => {
        let rejectRestore: (error: Error) => void = () => {};
        const { pendingRefresh } = renderSwitchingRefresh(
          () => new Promise((_, reject) => (rejectRestore = reject)),
        );

        await act(async () => {
          rejectRestore(thrownByClient(name));
          await pendingRefresh;
        });

        expect(mockResetKeyRingState).not.toHaveBeenCalled();
        expect(track).not.toHaveBeenCalled();
      },
    );
  });
});
