/**
 * @jest-environment node
 */
import { pickPairingTarget } from "../pickPairingTarget";

const lld = { id: "1", name: "lld" };
const lwm = { id: "2", name: "lwm" };
const restartedLld = { id: "10", name: "lld" };

describe("pickPairingTarget", () => {
  it("should pair with the only connected app", () => {
    expect(pickPairingTarget([lld], undefined)).toBe("1");
  });

  it("should pair with the newest app when nothing is targeted", () => {
    expect(pickPairingTarget([lld, restartedLld, lwm], undefined)).toBe("10");
  });

  it("should keep a target that is still connected", () => {
    expect(pickPairingTarget([lld, lwm], "1")).toBeUndefined();
  });

  it("should move to the newest app once the target is gone", () => {
    expect(pickPairingTarget([lwm, restartedLld], "1")).toBe("10");
  });

  it("should keep the target while no app is connected", () => {
    expect(pickPairingTarget([], "1")).toBeUndefined();
  });
});
