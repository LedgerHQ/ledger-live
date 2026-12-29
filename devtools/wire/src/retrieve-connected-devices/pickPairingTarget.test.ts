/**
 * @jest-environment node
 */
import { pickPairingTarget } from "./pickPairingTarget";

const lld = { id: "1", appId: "lld", name: "lld" };
const lwm = { id: "2", appId: "lwm", name: "lwm" };
const restartedLld = { id: "10", appId: "lld", name: "lld" };

describe("pickPairingTarget", () => {
  it("should pair with the only connected app", () => {
    expect(pickPairingTarget([lld], undefined)).toBe("1");
  });

  it("should pair with the newest app when nothing is targeted", () => {
    expect(pickPairingTarget([lld, restartedLld, lwm], undefined)).toBe("10");
  });

  it("should keep a target that is still connected", () => {
    expect(pickPairingTarget([lld, lwm], "1")).toBe("1");
  });

  it("should move to the newest app once the target is gone", () => {
    expect(pickPairingTarget([lwm, restartedLld], "1")).toBe("10");
  });

  it("should drop the target while no app is connected", () => {
    expect(pickPairingTarget([], "1")).toBeUndefined();
  });

  it("should pair again when the page reconnects to a restarted relay before the app", () => {
    const whileTheRelayIsEmpty = pickPairingTarget([], "1");
    const onceTheAppIsBack = pickPairingTarget([lld], whileTheRelayIsEmpty);

    expect(whileTheRelayIsEmpty).toBeUndefined();
    expect(onceTheAppIsBack).toBe("1");
  });

  describe("with a preferred app", () => {
    it("should pair with the preferred app rather than the newest one", () => {
      expect(pickPairingTarget([lld, lwm], undefined, "lld")).toBe("1");
    });

    it("should leave another app for the preferred one once it connects", () => {
      expect(pickPairingTarget([lld, lwm], "2", "lld")).toBe("1");
    });

    it("should keep a manual pick among instances of the preferred app", () => {
      expect(pickPairingTarget([lld, restartedLld], "1", "lld")).toBe("1");
    });

    it("should pair with the newest instance of the preferred app", () => {
      expect(pickPairingTarget([lld, lwm, restartedLld], undefined, "lld")).toBe("10");
    });

    it("should fall back to the usual pick while the preferred app is not connected", () => {
      expect(pickPairingTarget([lwm], undefined, "lld")).toBe("2");
    });

    it("should pair with the preferred app when it reconnects with a new uid", () => {
      expect(pickPairingTarget([lwm, restartedLld], "1", "lld")).toBe("10");
    });
  });
});
