import type { ZcashNativeEngine } from "./engineLoader";

const freshLoader = (): typeof import("./engineLoader") => {
  let module: typeof import("./engineLoader") | undefined;
  jest.isolateModules(() => {
    module = jest.requireActual<typeof import("./engineLoader")>("./engineLoader");
  });
  return module!;
};

const fakeEngine = {} as ZcashNativeEngine;

describe("loadZcashNativeEngine", () => {
  it("has no engine until the app registers a loader", () => {
    expect(freshLoader().loadZcashNativeEngine()).toBeNull();
  });

  it("loads the engine once and reuses it", async () => {
    const { setZcashNativeEngineLoader, loadZcashNativeEngine } = freshLoader();
    const load = jest.fn().mockResolvedValue(fakeEngine);
    setZcashNativeEngineLoader(load);

    await expect(loadZcashNativeEngine()).resolves.toBe(fakeEngine);
    await expect(loadZcashNativeEngine()).resolves.toBe(fakeEngine);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("tries again after a load that failed", async () => {
    const { setZcashNativeEngineLoader, loadZcashNativeEngine } = freshLoader();
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error("bundle not ready"))
      .mockResolvedValueOnce(fakeEngine);
    setZcashNativeEngineLoader(load);

    await expect(loadZcashNativeEngine()).rejects.toThrow("bundle not ready");
    await expect(loadZcashNativeEngine()).resolves.toBe(fakeEngine);
  });

  it("drops the engine loaded by a previous loader", async () => {
    const { setZcashNativeEngineLoader, loadZcashNativeEngine } = freshLoader();
    const otherEngine = {} as ZcashNativeEngine;
    setZcashNativeEngineLoader(async () => fakeEngine);
    await loadZcashNativeEngine();

    setZcashNativeEngineLoader(async () => otherEngine);

    await expect(loadZcashNativeEngine()).resolves.toBe(otherEngine);
  });
});
