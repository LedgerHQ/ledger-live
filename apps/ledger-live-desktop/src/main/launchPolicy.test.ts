import { enforceLaunchPolicy, findForbiddenArgs, findForbiddenEnvNames } from "./launchPolicy";

const run = (argv: string[], env: NodeJS.ProcessEnv) => {
  const exit = jest.fn();
  const warn = jest.fn();
  enforceLaunchPolicy({ argv, env, exit, warn });
  return { exit, warn, env };
};

describe("findForbiddenArgs", () => {
  it.each([
    "--remote-debugging-port=9222",
    "/remote-debugging-port=9222",
    "/inspect=9229",
    "-e",
    "/tmp/evil.js",
    "ledgerlive:accounts",
    "https://ledgerlive.com",
    "--remote-debugging-pipe",
    "--inspect=9229",
    "--ignore-certificate-errors",
    "--proxy-server=evil:8080",
    "--disable-web-security",
    "--js-flags=--expose-gc",
    "--user-data-dir=/tmp/evil",
    "--no-sandbox",
  ])("should forbid %s", arg => {
    expect(findForbiddenArgs([arg])).toEqual([arg]);
  });

  it.each(["ledgerlive://accounts", "ledgerwallet://swap?x=1", "--", "--updated", "-psn_0_12345"])(
    "should allow %s",
    arg => {
      expect(findForbiddenArgs([arg])).toEqual([]);
    },
  );
});

describe("findForbiddenEnvNames", () => {
  it.each([
    "NODE_OPTIONS",
    "ELECTRON_RUN_AS_NODE",
    "DYLD_INSERT_LIBRARIES",
    "SPECULOS_API_PORT",
    "SPECULOS_ADDRESS",
    "MOCK",
    "DEV_TOOLS",
    "PLAYWRIGHT_RUN",
    "BASE_SOCKET_URL",
    "DEVICE_PROXY_URL",
    "UPDATE_CHECK_PUBKEY",
    "LEDGER_CONFIG_DIRECTORY",
  ])("should forbid %s", name => {
    expect(findForbiddenEnvNames({ [name]: "1" })).toEqual([name]);
  });

  it.each([
    "PATH",
    "HOME",
    "LANG",
    "LC_ALL",
    "APPDATA",
    "LocalAppData",
    "SystemRoot",
    "HTTPS_PROXY",
  ])("should allow %s", name => {
    expect(findForbiddenEnvNames({ [name]: "x" })).toEqual([]);
  });
});

describe("enforceLaunchPolicy", () => {
  it("should exit without touching the environment when a forbidden switch is given", () => {
    const { exit, warn, env } = run(["app", "--remote-debugging-port=9222"], { MOCK: "1" });

    expect(exit).toHaveBeenCalledWith(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("--remote-debugging-port"));
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("9222"));
    expect(env).toEqual({ MOCK: "1" });
  });

  it("should start when the Windows updater relaunches the app", () => {
    const { exit, warn } = run(["C:\\Ledger Wallet.exe", "--updated"], {});

    expect(exit).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("should exit when a switch uses the Windows slash prefix", () => {
    const { exit, warn } = run(["app", "/remote-debugging-port=9222"], {});

    expect(exit).toHaveBeenCalledWith(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("/remote-debugging-port"));
  });

  it("should remove forbidden variables and keep the allowed ones", () => {
    const { exit, env } = run(["app", "ledgerlive://accounts"], {
      PATH: "/usr/bin",
      NODE_OPTIONS: "--require /tmp/evil.js",
      SPECULOS_API_PORT: "5000",
    });

    expect(exit).not.toHaveBeenCalled();
    expect(env).toEqual({ PATH: "/usr/bin" });
  });
});
