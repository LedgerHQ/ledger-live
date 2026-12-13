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
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { useOnKeyRingRefreshNeeded } from "@features/platform-ledger-sync";
import { Options, Steps } from "../../types/Activation";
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

beforeEach(() => {
  jest.clearAllMocks();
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

  // Without an already-member case the host stays on PinDisplay: setCurrentStep is not called again.
  it("goes back to the QR code step on an already-member failure once the digits showed", async () => {
    const acceptMembershipRequest = jest.fn(
      (_session: unknown, options: { onDisplayDigits: (digits: string) => void }) => {
        options.onDisplayDigits("123");
        return Promise.reject(thrownByClient("TrustchainAlreadyInitialized"));
      },
    );
    mockClient = fakeKeyRingClient({ acceptMembershipRequest });
    renderHook(() => useQRCodeHost({ currentOption: Options.SHOW_QR }), {
      overrideInitialState: withMemberState,
    });

    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalled());

    await waitFor(() => expect(mockSetCurrentStep).toHaveBeenLastCalledWith(Steps.QrCodeMethod));
    expect(mockSetCurrentStep).toHaveBeenNthCalledWith(1, Steps.PinDisplay);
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

describe("useOnKeyRingRefreshNeeded", () => {
  const session = selectKeyRingSession({ trustchain: MEMBER_STATE });

  async function refreshFailingWith(error: Error) {
    mockClient = fakeKeyRingClient({ restore: () => Promise.reject(error) });
    const { result } = renderHook(
      () =>
        useOnKeyRingRefreshNeeded(mockClient, {
          resetOnCategories: ["member-removed", "not-allowed"],
          readTreeIdAt: "render",
        }),
      { overrideInitialState: withMemberState },
    );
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
});
