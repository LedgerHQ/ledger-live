import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { toKeyRingError, type KeyRingClient } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { act, renderHook, waitFor } from "tests/testSetup";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { setFlow } from "~/renderer/actions/walletSync";
import { useQRCode } from "../hooks/useQRCode";

let client: KeyRingClient;

jest.mock("../hooks/useKeyRingClient", () => ({ useKeyRingClient: () => client }));
jest.mock("../hooks/useInstanceName", () => ({ useInstanceName: () => "Desktop instance" }));

function v1Error(name: string): Error {
  const error = toKeyRingError(Object.assign(new Error(name), { name }));
  if (!error) throw new Error(`${name} is not a key ring error`);
  return error;
}

// A restart waits for the next QR code, as the real client does.
async function failWith(error: Error, step: Step = Step.SynchronizeWithQRCode) {
  const acceptMembershipRequest = jest
    .fn<Promise<never>, []>()
    .mockRejectedValueOnce(error)
    .mockReturnValue(new Promise(() => {}));
  client = fakeKeyRingClient({ acceptMembershipRequest });
  const view = renderHook(() => useQRCode({}), {
    initialState: { trustchain: mockKeyRingState({ trustchain: null }) },
  });
  act(() => {
    view.store.dispatch(setFlow({ flow: Flow.Synchronize, step }));
  });
  act(() => view.result.current.startQRCodeProcessing());
  await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalled());
  return { ...view, acceptMembershipRequest };
}

describe("useQRCode", () => {
  it("should show the unbacked error when this device seed has no key tree (NoTrustchainInitialized)", async () => {
    const { store } = await failWith(v1Error("NoTrustchainInitialized"));

    await waitFor(() => expect(store.getState().walletSync.step).toBe(Step.UnbackedError));
  });

  it("should show the pin code error on an invalid code (InvalidDigitsError)", async () => {
    const { store } = await failWith(v1Error("InvalidDigitsError"));

    await waitFor(() => expect(store.getState().walletSync.step).toBe(Step.PinCodeError));
  });

  it("should show a new QR code on a protocol error while the QR code shows (QRCodeProtocolError)", async () => {
    const { store, acceptMembershipRequest } = await failWith(v1Error("QRCodeProtocolError"));

    await waitFor(() => expect(acceptMembershipRequest).toHaveBeenCalledTimes(2));
    expect(store.getState().walletSync.step).toBe(Step.SynchronizeWithQRCode);
  });

  it("should go back to the QR code step on a protocol error elsewhere (QRCodeProtocolError)", async () => {
    const { store, acceptMembershipRequest } = await failWith(
      v1Error("QRCodeProtocolError"),
      Step.PinCode,
    );

    await waitFor(() => expect(store.getState().walletSync.step).toBe(Step.SynchronizeWithQRCode));
    expect(acceptMembershipRequest).toHaveBeenCalledTimes(1);
  });

  it("should go to the QR code step when this instance is a member already (TrustchainAlreadyInitialized)", async () => {
    const { store } = await failWith(v1Error("TrustchainAlreadyInitialized"), Step.PinCode);

    await waitFor(() => expect(store.getState().walletSync.step).toBe(Step.SynchronizeWithQRCode));
  });

  it("should leave the flow untouched on an unrelated error", async () => {
    const error = new Error("boom");
    const { result, store } = await failWith(error, Step.PinCode);

    await waitFor(() => expect(result.current.error).toBe(error));

    expect(store.getState().walletSync.step).toBe(Step.PinCode);
  });
});
