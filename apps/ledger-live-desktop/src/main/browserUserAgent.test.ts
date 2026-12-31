import type { WebContents } from "electron";

type BrowserUserAgent = typeof import("./browserUserAgent");

const METADATA = {
  architecture: "arm",
  bitness: "64",
  brands: [{ brand: "Chromium", version: "156" }],
  fullVersionList: [{ brand: "Chromium", version: "156.0.8078.159" }],
  mobile: false,
  model: "",
  platform: "macOS",
  platformVersion: "26.7.1",
  wow64: false,
};

const flush = () => new Promise(resolve => setImmediate(resolve));

const makeContents = ({ attachThrows = false } = {}) => {
  const listeners: Array<(event: unknown, method: string, params: unknown) => void> = [];
  const commands: Array<[string, unknown, string | undefined]> = [];
  const contents = {
    debugger: {
      attach: jest.fn(() => {
        if (attachThrows) throw new Error("Another debugger is already attached");
      }),
      on: jest.fn((_name: string, listener: (typeof listeners)[number]) =>
        listeners.push(listener),
      ),
      sendCommand: jest.fn((method: string, params: unknown, sessionId?: string) => {
        commands.push([method, params, sessionId]);
        return Promise.resolve({});
      }),
    },
    executeJavaScriptInIsolatedWorld: jest.fn(() => Promise.resolve(METADATA)),
  };
  const emit = (method: string, params: unknown) => {
    for (const listener of listeners) listener({}, method, params);
  };
  return { contents, commands, emit, asWebContents: contents as unknown as WebContents };
};

describe("browserUserAgent", () => {
  let module: BrowserUserAgent;

  beforeEach(() => {
    jest.isolateModules(() => {
      module = jest.requireActual("./browserUserAgent");
    });
  });

  describe("toUserAgentMetadata", () => {
    it("keeps the fields DevTools expects", () => {
      expect(module.toUserAgentMetadata({ ...METADATA, extra: "dropped" })).toEqual(METADATA);
    });

    it.each([
      ["no value", undefined],
      ["missing brands", { ...METADATA, brands: undefined }],
      ["malformed brands", { ...METADATA, brands: [{ brand: 1 }] }],
      ["missing platform", { ...METADATA, platform: undefined }],
      ["non-boolean mobile", { ...METADATA, mobile: "no" }],
    ])("rejects %s", (_label, values) => {
      expect(module.toUserAgentMetadata(values)).toBeUndefined();
    });
  });

  it("overrides the page and every attached frame or worker, then resumes them", async () => {
    const source = makeContents();
    module.loadUserAgentMetadata(source.asWebContents);
    await flush();
    const target = makeContents();

    module.overrideUserAgent(target.asWebContents, "browser user agent");
    target.emit("Target.attachedToTarget", { sessionId: "iframe" });
    target.emit("Page.frameNavigated", { sessionId: "ignored" });
    await flush();

    const override = { userAgent: "browser user agent", userAgentMetadata: METADATA };
    const autoAttach = { autoAttach: true, waitForDebuggerOnStart: true, flatten: true };
    expect(target.contents.debugger.attach).toHaveBeenCalledWith("1.3");
    expect(target.commands).toEqual([
      ["Emulation.setUserAgentOverride", override, undefined],
      ["Target.setAutoAttach", autoAttach, undefined],
      ["Emulation.setUserAgentOverride", override, "iframe"],
      ["Target.setAutoAttach", autoAttach, "iframe"],
      ["Runtime.runIfWaitingForDebugger", {}, "iframe"],
    ]);
  });

  it("pauses new frames before the metadata arrives, then completes their override", async () => {
    let resolveMetadata: (values: typeof METADATA) => void = jest.fn();
    const source = makeContents();
    source.contents.executeJavaScriptInIsolatedWorld.mockReturnValue(
      new Promise<typeof METADATA>(resolve => {
        resolveMetadata = resolve;
      }),
    );
    module.loadUserAgentMetadata(source.asWebContents);
    const target = makeContents();

    module.overrideUserAgent(target.asWebContents, "browser user agent");
    target.emit("Target.attachedToTarget", { sessionId: "iframe" });

    const autoAttach = { autoAttach: true, waitForDebuggerOnStart: true, flatten: true };
    const bare = { userAgent: "browser user agent" };
    expect(target.commands).toEqual([
      ["Emulation.setUserAgentOverride", bare, undefined],
      ["Target.setAutoAttach", autoAttach, undefined],
      ["Emulation.setUserAgentOverride", bare, "iframe"],
      ["Target.setAutoAttach", autoAttach, "iframe"],
    ]);

    resolveMetadata(METADATA);
    await flush();

    const full = { ...bare, userAgentMetadata: METADATA };
    expect(target.commands.slice(4)).toEqual(
      expect.arrayContaining([
        ["Emulation.setUserAgentOverride", full, undefined],
        ["Emulation.setUserAgentOverride", full, "iframe"],
        ["Runtime.runIfWaitingForDebugger", {}, "iframe"],
      ]),
    );
    expect(target.commands.at(-1)).toEqual(["Runtime.runIfWaitingForDebugger", {}, "iframe"]);
  });

  it("resumes new frames after a second when the metadata never arrives", async () => {
    jest.useFakeTimers();
    try {
      const source = makeContents();
      source.contents.executeJavaScriptInIsolatedWorld.mockReturnValue(
        new Promise(() => {}) as Promise<typeof METADATA>,
      );
      module.loadUserAgentMetadata(source.asWebContents);
      const target = makeContents();

      module.overrideUserAgent(target.asWebContents, "browser user agent");
      target.emit("Target.attachedToTarget", { sessionId: "iframe" });
      await jest.advanceTimersByTimeAsync(999);
      expect(target.commands).not.toContainEqual(["Runtime.runIfWaitingForDebugger", {}, "iframe"]);

      await jest.advanceTimersByTimeAsync(1);
      expect(target.commands).toContainEqual(["Runtime.runIfWaitingForDebugger", {}, "iframe"]);
    } finally {
      jest.useRealTimers();
    }
  });

  it("reads the metadata once, in an isolated world", () => {
    const source = makeContents();

    module.loadUserAgentMetadata(source.asWebContents);
    module.loadUserAgentMetadata(makeContents().asWebContents);

    expect(source.contents.executeJavaScriptInIsolatedWorld).toHaveBeenCalledTimes(1);
    expect(source.contents.executeJavaScriptInIsolatedWorld).toHaveBeenCalledWith(1001, [
      { code: expect.stringContaining("getHighEntropyValues") },
    ]);
  });

  it("resumes an attached target even when its override fails", async () => {
    const target = makeContents();
    target.contents.debugger.sendCommand.mockImplementation((method: string, params, sessionId) => {
      target.commands.push([method, params, sessionId]);
      return method === "Runtime.runIfWaitingForDebugger"
        ? Promise.resolve({})
        : Promise.reject(new Error("not supported"));
    });

    module.overrideUserAgent(target.asWebContents, "browser user agent");
    target.emit("Target.attachedToTarget", { sessionId: "worker" });
    await flush();

    expect(target.commands).toContainEqual(["Runtime.runIfWaitingForDebugger", {}, "worker"]);
  });

  it("overrides without metadata when it could not be read", async () => {
    const target = makeContents();

    module.overrideUserAgent(target.asWebContents, "browser user agent");
    await flush();

    expect(target.commands[0]).toEqual([
      "Emulation.setUserAgentOverride",
      { userAgent: "browser user agent" },
      undefined,
    ]);
  });

  it("leaves the contents alone when another debugger is attached", () => {
    const target = makeContents({ attachThrows: true });

    module.overrideUserAgent(target.asWebContents, "browser user agent");

    expect(target.contents.debugger.on).not.toHaveBeenCalled();
    expect(target.contents.debugger.sendCommand).not.toHaveBeenCalled();
  });
});
