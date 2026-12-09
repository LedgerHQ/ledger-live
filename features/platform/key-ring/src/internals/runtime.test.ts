import { keyRingInitialState, keyRingReset } from "@domain/entity-key-ring";
import { mockKeyRingMemberKeyRecord } from "@domain/entity-key-ring/schema.mock";
import type { KeyRingAction } from "../types";
import { findRuntime, runtimePartsOf, toRuntime } from "./runtime";
import { createV1Runtime } from "./v1/runtime";

const ACTION: KeyRingAction = keyRingReset(mockKeyRingMemberKeyRecord());

describe("the runtime handle", () => {
  it("should find the runtime of a thunk extra argument", () => {
    const runtime = toRuntime(createV1Runtime(() => keyRingInitialState));

    expect(findRuntime({ other: 1, keyRingRuntime: runtime })).toBe(runtime);
    expect(runtimePartsOf(runtime).readIdentity()).toEqual({
      trustchain: keyRingInitialState.trustchain,
      memberCredentials: keyRingInitialState.memberCredentials,
    });
  });

  it("should not find a runtime this package did not build", () => {
    expect(findRuntime({ keyRingRuntime: { kind: "KeyRingRuntime" } })).toBeUndefined();
    expect(findRuntime(null)).toBeUndefined();
    expect(() => runtimePartsOf({ kind: "KeyRingRuntime" })).toThrow("Unknown key ring runtime");
  });
});
