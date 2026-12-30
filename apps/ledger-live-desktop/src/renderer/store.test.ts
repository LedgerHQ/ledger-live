import { store as storeBridge } from "~/renderer/bridge";
import { getStoreValue, observeStoreWrites, resetStore, setStoreValue } from "./store";

jest.mock("~/renderer/bridge", () => ({
  bootstrap: {
    liveAppStore: Object.freeze({
      "liveapp:protect%2Dprod:color": "old",
      "liveapp:protect%2Dprod:locale": "fr",
      "liveapp:protect%2Dprod:saved": "kept",
      "liveapp:protect%2Dprod:STATE": "",
    }),
  },
  store: {
    set: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
    clearLegacy: jest.fn().mockResolvedValue(undefined),
  },
}));

const pending = (call: (...args: never[]) => Promise<void>) => {
  let reject!: (error: Error) => void;
  jest
    .mocked(call)
    .mockReturnValueOnce(new Promise((_resolve, rejectCall) => (reject = rejectCall)));
  return reject;
};

describe("renderer store", () => {
  it("should ignore writes started before subscription even if they finish afterwards", async () => {
    const onWrite = jest.fn();
    const earlierWrite = setStoreValue("restore", "true", "protect-prod");
    const subscription = observeStoreWrites("restore", "protect-prod").subscribe(onWrite);
    await earlierWrite;
    subscription.unsubscribe();
    expect(onWrite).not.toHaveBeenCalled();
  });

  it("should report only new persisted writes for the watched key, including repeated values", async () => {
    const onWrite = jest.fn();
    await setStoreValue("restore", "true", "protect-prod");
    const subscription = observeStoreWrites("restore", "protect-prod").subscribe(onWrite);
    const rejectWrite = pending(storeBridge.set);
    const write = setStoreValue("restore", "true", "protect-prod");
    rejectWrite(new Error("EACCES"));
    await expect(write).rejects.toThrow("EACCES");
    expect(onWrite).not.toHaveBeenCalled();
    await setStoreValue("restore", "true", "protect-prod");
    subscription.unsubscribe();
    await setStoreValue("restore", "false", "protect-prod");
    expect(onWrite).toHaveBeenCalledTimes(1);
    expect(onWrite).toHaveBeenCalledWith("true");
  });

  it("should persist a value under a key that keeps its store apart", async () => {
    await setStoreValue("layout.size", "large", "protect-prod");

    expect(storeBridge.set).toHaveBeenCalledWith("liveapp:protect%2Dprod:layout%2Esize", "large");
    expect(getStoreValue("layout.size", "protect-prod")).toBe("large");
  });

  it("should not let a store read a value another store wrote", async () => {
    await setStoreValue("bar-baz", "written by foo", "foo");
    await setStoreValue("baz", "written by foo-bar", "foo-bar");

    expect(getStoreValue("bar-baz", "foo")).toBe("written by foo");
    expect(getStoreValue("baz", "foo-bar")).toBe("written by foo-bar");
  });

  it("should read a value saved in an earlier session", () => {
    expect(getStoreValue("color", "protect-prod")).toBe("old");
  });

  it("should keep prototype-named store ids and keys as plain values", async () => {
    await setStoreValue("__proto__", "yes", "constructor");

    expect(getStoreValue("__proto__", "constructor")).toBe("yes");
    expect(Object.keys(Object.prototype)).toHaveLength(0);
  });

  it("should not read an inherited property as a stored value", () => {
    expect(getStoreValue("toString", "protect-prod")).toBeUndefined();
  });

  it("should return undefined for an empty value", () => {
    expect(getStoreValue("STATE", "protect-prod")).toBeUndefined();
  });

  it("should bring the previous value back when main fails to persist a write", async () => {
    jest.mocked(storeBridge.set).mockRejectedValueOnce(new Error("EACCES"));

    await expect(setStoreValue("locale", "BE", "protect-prod")).rejects.toThrow("EACCES");

    expect(getStoreValue("locale", "protect-prod")).toBe("fr");
  });

  it("should forget a new key when main fails to persist it", async () => {
    jest.mocked(storeBridge.set).mockRejectedValueOnce(new Error("EACCES"));

    await expect(setStoreValue("fresh", "value", "protect-prod")).rejects.toThrow("EACCES");

    expect(getStoreValue("fresh", "protect-prod")).toBeUndefined();
  });

  it("should keep a concurrent write to another key when an earlier write fails", async () => {
    const rejectFirst = pending(storeBridge.set);

    const first = setStoreValue("first", "a", "protect-prod");
    await setStoreValue("second", "b", "protect-prod");
    rejectFirst(new Error("EACCES"));

    await expect(first).rejects.toThrow("EACCES");
    expect(getStoreValue("first", "protect-prod")).toBeUndefined();
    expect(getStoreValue("second", "protect-prod")).toBe("b");
  });

  it("should keep a later write to the same key when an earlier write fails", async () => {
    const rejectFirst = pending(storeBridge.set);

    const first = setStoreValue("mode", "a", "protect-prod");
    await setStoreValue("mode", "b", "protect-prod");
    rejectFirst(new Error("EACCES"));

    await expect(first).rejects.toThrow("EACCES");
    expect(getStoreValue("mode", "protect-prod")).toBe("b");
  });

  it("should bring the persisted value back when overlapping writes to a key both fail", async () => {
    const rejectFirst = pending(storeBridge.set);
    const rejectSecond = pending(storeBridge.set);

    const first = setStoreValue("color", "a", "protect-prod");
    const second = setStoreValue("color", "b", "protect-prod");
    rejectFirst(new Error("EACCES"));

    await expect(first).rejects.toThrow("EACCES");
    expect(getStoreValue("color", "protect-prod")).toBe("b");

    rejectSecond(new Error("EACCES"));

    await expect(second).rejects.toThrow("EACCES");
    expect(getStoreValue("color", "protect-prod")).toBe("old");
  });

  it("should keep a later identical write when an earlier one fails", async () => {
    const rejectFirst = pending(storeBridge.set);

    const first = setStoreValue("lang", "en", "protect-prod");
    await setStoreValue("lang", "en", "protect-prod");
    rejectFirst(new Error("EACCES"));

    await expect(first).rejects.toThrow("EACCES");
    expect(getStoreValue("lang", "protect-prod")).toBe("en");
  });

  it("should keep every value and the legacy file when main fails to clear the store", async () => {
    jest.mocked(storeBridge.clear).mockRejectedValueOnce(new Error("EBUSY"));

    await expect(resetStore()).rejects.toThrow("EBUSY");

    expect(getStoreValue("saved", "protect-prod")).toBe("kept");
    expect(storeBridge.clearLegacy).not.toHaveBeenCalled();
  });

  it("should keep saved values and a later write when a clear fails", async () => {
    const rejectClear = pending(storeBridge.clear);

    const reset = resetStore();
    await setStoreValue("after-reset", "value", "protect-prod");
    rejectClear(new Error("EBUSY"));

    await expect(reset).rejects.toThrow("EBUSY");
    expect(getStoreValue("saved", "protect-prod")).toBe("kept");
    expect(getStoreValue("after-reset", "protect-prod")).toBe("value");
  });

  it("should finish the reset when main cannot clear the legacy file", async () => {
    jest.mocked(storeBridge.clearLegacy).mockRejectedValueOnce(new Error("EBUSY"));

    await expect(resetStore()).resolves.toBeUndefined();

    expect(getStoreValue("saved", "protect-prod")).toBeUndefined();
  });

  it("should forget every value and delete the legacy file on reset", async () => {
    await resetStore();

    expect(getStoreValue("saved", "protect-prod")).toBeUndefined();
    expect(storeBridge.clear).toHaveBeenCalled();
    expect(storeBridge.clearLegacy).toHaveBeenCalled();
  });
});
