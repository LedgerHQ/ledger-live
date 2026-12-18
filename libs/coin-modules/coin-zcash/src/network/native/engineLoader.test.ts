const ENGINE = "@ledgerhq/zcash-utils-react-native";

const freshLoader = (): typeof import("./engineLoader") => {
  let module: typeof import("./engineLoader") | undefined;
  jest.isolateModules(() => {
    module = jest.requireActual<typeof import("./engineLoader")>("./engineLoader");
  });
  return module!;
};

describe("loadZcashNativeEngine", () => {
  beforeEach(() => {
    jest.resetModules();
  });

  afterEach(() => {
    jest.dontMock(ENGINE);
  });

  it("does not load the engine before the first call", () => {
    const factory = jest.fn(() => ({ chainTip: jest.fn() }));
    jest.doMock(ENGINE, factory);

    freshLoader();

    expect(factory).not.toHaveBeenCalled();
  });

  it("loads the engine once and reuses it", async () => {
    const factory = jest.fn(() => ({ chainTip: jest.fn() }));
    jest.doMock(ENGINE, factory);
    const { loadZcashNativeEngine } = freshLoader();

    const first = await loadZcashNativeEngine();
    const second = await loadZcashNativeEngine();

    expect(second).toBe(first);
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it("tries again after a load that failed", async () => {
    const chainTip = jest.fn();
    let attempts = 0;
    jest.doMock(ENGINE, () => {
      attempts += 1;
      if (attempts === 1) throw new Error("native module not linked");
      return { chainTip };
    });
    const { loadZcashNativeEngine } = freshLoader();

    await expect(loadZcashNativeEngine()).rejects.toThrow("native module not linked");
    await expect(loadZcashNativeEngine()).resolves.toMatchObject({ chainTip });
  });
});
