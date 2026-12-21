import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import {
  resetKeyRingState,
  toKeyRingError,
  type KeyRingAcceptMembershipRequestOptions,
  type KeyRingClient,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import { fakeKeyRingClient, keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { act, renderHook, waitFor } from "tests/testSetup";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { useQRCode } from "../hooks/useQRCode";
import type { AppDispatch } from "~/state-manager/configureStore";

let client: KeyRingClient;

jest.mock("../hooks/useKeyRingClient", () => ({ useKeyRingClient: () => client }));
jest.mock("../hooks/useInstanceName", () => ({ useInstanceName: () => "Desktop instance" }));

function v1Error(name: string): Error {
  const error = toKeyRingError(Object.assign(new Error(name), { name }));
  if (!error) throw new Error(`${name} is not a key ring error`);
  return error;
}

async function failWith(error: Error) {
  client = fakeKeyRingClient({ acceptMembershipRequest: jest.fn().mockRejectedValue(error) });
  const view = renderHook(() => useQRCode({}), {
    initialState: { trustchain: mockKeyRingState({ trustchain: null }) },
  });
  act(() => view.result.current.startQRCodeProcessing());
  await waitFor(() => expect(view.result.current.error).toBe(error));
  return view;
}

describe("useQRCode", () => {
  it("should show the unbacked error when this device seed has no key tree (NoTrustchainInitialized)", async () => {
    const { store } = await failWith(v1Error("NoTrustchainInitialized"));

    expect(store.getState().walletSync.step).toBe(Step.UnbackedError);
  });

  it("should show the pin code error on an invalid code (InvalidDigitsError)", async () => {
    const { store } = await failWith(v1Error("InvalidDigitsError"));

    expect(store.getState().walletSync.step).toBe(Step.PinCodeError);
  });

  it("should leave the flow untouched on an unrelated error", async () => {
    const { store } = await failWith(new Error("boom"));

    expect(store.getState().walletSync.step).not.toBe(Step.UnbackedError);
    expect(store.getState().walletSync.step).not.toBe(Step.PinCodeError);
  });

  it("should clear the digits and go back to the activation when Ledger Sync is reset during the pairing", async () => {
    let resolvePairing: (update: KeyRingTreeUpdate) => void = () => {};
    client = fakeKeyRingClient({
      acceptMembershipRequest: (
        _session: unknown,
        options: KeyRingAcceptMembershipRequestOptions,
      ) => {
        options.onDisplayDigits("123");
        return new Promise(resolve => (resolvePairing = resolve));
      },
    });
    const { result, store } = renderHook(() => useQRCode({}), {
      initialState: { trustchain: mockKeyRingState({ trustchain: null }) },
    });
    act(() => result.current.startQRCodeProcessing());
    await waitFor(() => expect(store.getState().walletSync.qrCodePinCode).toBe("123"));

    await act(async () => {
      (store.dispatch as AppDispatch)(resetKeyRingState());
      resolvePairing(keyRingTreeUpdateFixture(mockKeyRingTreeRecord()));
    });

    await waitFor(() => expect(store.getState().walletSync.step).toBe(Step.CreateOrSynchronize));
    expect(store.getState().walletSync.flow).toBe(Flow.Activation);
    expect(store.getState().walletSync.qrCodePinCode).toBeNull();
    expect(store.getState().trustchain.trustchain).toBeNull();
    expect(result.current.error).toBeNull();
  });
});
