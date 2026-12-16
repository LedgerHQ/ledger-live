import {
  mockKeyRingMemberKeyRecord,
  mockKeyRingTreeRecord,
} from "@domain/entity-key-ring/schema.mock";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { renderHook } from "tests/testSetup";
import { useKeyRingDevToolCallbacks } from "./useKeyRingDevToolCallbacks";

function renderCallbacks() {
  const state = mockKeyRingState();
  const view = renderHook(() => useKeyRingDevToolCallbacks(), {
    initialState: { trustchain: state },
  });
  return { ...view, state };
}

describe("useKeyRingDevToolCallbacks", () => {
  it("should store the key tree the tool established", () => {
    const { result, store } = renderCallbacks();
    const tree = mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" });

    result.current.onTrustchainChange(tree);

    expect(store.getState().trustchain.trustchain).toEqual(tree);
  });

  it("should dispatch nothing when the tool clears the key tree locally", () => {
    const { result, store, state } = renderCallbacks();

    result.current.onTrustchainChange(null);

    expect(store.getState().trustchain).toEqual(state);
  });

  it("should store the member key the tool established", () => {
    const { result, store } = renderCallbacks();
    const memberKey = mockKeyRingMemberKeyRecord({ pubkey: `03${"d".repeat(64)}` });

    result.current.onMemberCredentialsChange(memberKey);

    expect(store.getState().trustchain.memberCredentials).toEqual(memberKey);
  });

  it("should reset the key ring state when the tool clears the member key", () => {
    const { result, store, state } = renderCallbacks();

    result.current.onMemberCredentialsChange(null);

    expect(store.getState().trustchain.trustchain).toBeNull();
    expect(store.getState().trustchain.memberCredentials).not.toEqual(state.memberCredentials);
  });
});
