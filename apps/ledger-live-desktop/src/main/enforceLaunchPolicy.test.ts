import { applyLaunchPolicy } from "./enforceLaunchPolicy";

const mockExit = jest.fn();

jest.mock("electron", () => ({ app: { exit: (code: number) => mockExit(code) } }));

const globals = globalThis as unknown as { ["__LOCKED_DOWN__"]: boolean };
const originalPlatform = process.platform;
const originalArgv = process.argv;
const originalEnv = process.env;

const setPlatform = (platform: NodeJS.Platform) =>
  Object.defineProperty(process, "platform", { value: platform });

const setDefaultApp = (defaultApp: boolean | undefined) =>
  Object.defineProperty(process, "defaultApp", { value: defaultApp, configurable: true });

describe("applyLaunchPolicy", () => {
  beforeEach(() => {
    mockExit.mockClear();
    process.env = { PATH: "/usr/bin", NODE_OPTIONS: "--inspect", MOCK: "1" };
    process.argv = ["app", "ledgerlive://accounts"];
    globals["__LOCKED_DOWN__"] = true;
    setPlatform("darwin");
  });

  afterEach(() => {
    globals["__LOCKED_DOWN__"] = false;
    setPlatform(originalPlatform);
    setDefaultApp(undefined);
    process.argv = originalArgv;
    process.env = originalEnv;
  });

  it("should keep the environment of a build that is not locked down", () => {
    globals["__LOCKED_DOWN__"] = false;

    applyLaunchPolicy();

    expect(process.env).toEqual({ PATH: "/usr/bin", NODE_OPTIONS: "--inspect", MOCK: "1" });
  });

  it("should keep the environment on a platform without fuses", () => {
    setPlatform("linux");

    applyLaunchPolicy();

    expect(process.env.MOCK).toBe("1");
  });

  it("should drop the variables a locked down build does not use", () => {
    applyLaunchPolicy();

    expect(process.env).toEqual({ PATH: "/usr/bin" });
    expect(mockExit).not.toHaveBeenCalled();
  });

  it("should exit on a launch switch a locked down build does not accept", () => {
    process.argv = ["app", "--remote-debugging-port=9222"];
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    applyLaunchPolicy();

    expect(mockExit).toHaveBeenCalledWith(1);
  });

  it("should start a production bundle passed to the stock Electron binary", () => {
    setDefaultApp(true);
    process.argv = ["electron", "./.webpack/main.bundle.js", "ledgerlive://accounts"];

    applyLaunchPolicy();

    expect(mockExit).not.toHaveBeenCalled();
  });

  it("should exit on a launch switch passed alongside a production bundle", () => {
    setDefaultApp(true);
    process.argv = ["electron", "./.webpack/main.bundle.js", "--remote-debugging-port=9222"];
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    applyLaunchPolicy();

    expect(mockExit).toHaveBeenCalledWith(1);
  });
});
