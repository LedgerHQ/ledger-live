import {
  buildBeforeSend,
  getDatadogBuildConfig,
  rewriteAsarUrls,
  toDatadogStackFrames,
} from "./config";

jest.mock("~/datadog/anonymizer", () => ({
  __esModule: true,
  default: {
    filepathRecursiveReplacer: jest.fn((obj: Record<string, unknown>) => {
      obj._anonymized = true;
    }),
  },
}));

jest.mock("./ignoreErrors", () => ({
  shouldIgnoreErrorMessage: jest.fn((msg: string) => msg.includes("IGNORE_ME")),
}));

const EXTENDED_KEY = `xpub6C${"TestKey".repeat(15)}`;
const ACCOUNT_ID = `js:2:bitcoin:${EXTENDED_KEY}:native_segwit`;
const REDACTED_ACCOUNT_ID = "js:2:bitcoin:[redacted]:native_segwit";

describe("datadog config", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getDatadogBuildConfig", () => {
    it("should return config from build globals (null in Jest) and default values", () => {
      const result = getDatadogBuildConfig();
      expect(result).toEqual({
        applicationId: null,
        clientToken: null,
        env: "production",
        service: "ledger-live-desktop",
        site: "datadoghq.eu",
      });
    });
  });

  describe("buildBeforeSend", () => {
    it("should return false when shouldSend returns false", () => {
      const shouldSend = jest.fn().mockReturnValue(false);
      const beforeSend = buildBeforeSend(shouldSend);
      expect(beforeSend({}, undefined)).toBe(false);
      expect(shouldSend).toHaveBeenCalledTimes(1);
    });

    it("should return true for non-object event", () => {
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      expect(beforeSend(null, undefined)).toBe(true);
      expect(beforeSend("string", undefined)).toBe(true);
    });

    it("should return false when error message matches ignore list", () => {
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      const event = { error: { message: "IGNORE_ME please" } };
      expect(beforeSend(event, undefined)).toBe(false);
    });

    it("should return false when event.message matches ignore list", () => {
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      expect(beforeSend({ message: "IGNORE_ME" }, undefined)).toBe(false);
    });

    it("should remove server_name from event", () => {
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      const event = { server_name: "my-machine", message: "ok" };
      expect(beforeSend(event, undefined)).toBe(true);
      expect(event).not.toHaveProperty("server_name");
    });

    it("should return true for an event with no message", () => {
      const beforeSend = buildBeforeSend(() => true);
      expect(beforeSend({ foo: "bar" }, undefined)).toBe(true);
    });

    it("should return true when asar url rewrite throws (continues silently)", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event: Record<string, unknown> = {};
      Object.defineProperty(event, "boom", {
        enumerable: true,
        get() {
          throw new Error("getter boom");
        },
      });
      expect(beforeSend(event, undefined)).toBe(true);
    });

    it("should call anonymizer and return true for sendable event", () => {
      const anonymizer = jest.requireMock("~/datadog/anonymizer").default;
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      const event: Record<string, unknown> = { message: "Some error" };
      expect(beforeSend(event, undefined)).toBe(true);
      expect(anonymizer.filepathRecursiveReplacer).toHaveBeenCalledWith(event);
      expect(event._anonymized).toBe(true);
    });

    it("should return false when anonymizer throws (drops event for PII safety)", () => {
      const anonymizer = jest.requireMock("~/datadog/anonymizer").default;
      jest.mocked(anonymizer.filepathRecursiveReplacer).mockImplementationOnce(() => {
        throw new Error("anonymizer failed");
      });
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      const event = { message: "ok" };
      expect(beforeSend(event, undefined)).toBe(false);
    });

    it("should rewrite asar file:// urls in the error stack", () => {
      const shouldSend = jest.fn().mockReturnValue(true);
      const beforeSend = buildBeforeSend(shouldSend);
      const event: Record<string, unknown> = {
        error: {
          message: "CrashTestRendering",
          stack: [
            "Error: CrashTestRendering",
            "    at E0 (file:///Applications/Ledger%20Wallet%20Beta.app/Contents/Resources/app.asar/.webpack/renderer.bundle.js:8166:265)",
            "    at iV (file:///Applications/Ledger%20Wallet%20Beta.app/Contents/Resources/app.asar/.webpack/renderer.bundle.js:1447:337795)",
          ].join("\n"),
        },
      };
      expect(beforeSend(event, undefined)).toBe(true);
      const stack = (event.error as Record<string, string>).stack;
      expect(stack).toContain("https://app.asar/.webpack/renderer.bundle.js:8166:265");
      expect(stack).toContain("https://app.asar/.webpack/renderer.bundle.js:1447:337795");
      expect(stack).not.toContain("file://");
    });

    it("scrubs wallet address from resource.url", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        resource: {
          url: "https://api.ledger.com/blockchain/v4/eth/address/0x9aa99c23f67c81701c772b106b4f83f6e858dd2e/txs",
        },
      };
      beforeSend(event, undefined);
      expect((event.resource as Record<string, unknown>).url).toBe(
        "https://api.ledger.com/blockchain/v4/eth/address/[redacted]/txs",
      );
    });

    it("scrubs a Portfolio account id from a resource url before the event is sent", () => {
      const beforeSend = buildBeforeSend(() => true);
      const address = "0x9aa99c23f67c81701c772b106b4f83f6e858dd2e";
      const event = {
        resource: {
          url: `https://svc.example/v1/portfolio/p/accounts/base:${address}/addresses?account=base:${address}&currency=usd`,
        },
      };
      beforeSend(event, undefined);
      const url = (event.resource as Record<string, unknown>).url as string;
      expect(url).not.toContain(address);
      expect(url).toContain("/accounts/[redacted]/addresses");
      expect(url).toContain("account=[redacted]");
      expect(url).toContain("currency=usd");
    });

    it("scrubs wallet address from action.target.name", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        action: {
          type: "click",
          target: {
            name: 'click on { "xpub": "xpub6ExampleExampleExample1", "index": 0 }',
          },
        },
      };
      beforeSend(event, undefined);
      expect(
        ((event.action as Record<string, unknown>).target as Record<string, unknown>).name,
      ).toBe('click on { "xpub": "[redacted]", "index": [redacted] }');
    });

    it("removes the query string from the resource url of the app page", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        resource: {
          url: "https://app.asar/.webpack/index.html?theme=dark&appDirname=%2Fopt%2Fexample",
        },
      };
      beforeSend(event, undefined);
      expect(event.resource.url).toBe("https://app.asar/.webpack/index.html");
    });

    it("redacts the words holding a digit or a shortened value from the name of a click", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        action: { type: "click", target: { name: "Bitcoin 2 Legacy 1abCd...wXyZ9 $1,234.56" } },
      };
      beforeSend(event, undefined);
      expect(event.action.target.name).toBe("Bitcoin [redacted] Legacy [redacted]");
    });

    it("keeps the name of a custom action", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = { action: { type: "custom", target: { name: "WalletAPI SignTransaction 2" } } };
      beforeSend(event, undefined);
      expect(event.action.target.name).toBe("WalletAPI SignTransaction 2");
    });

    it("keeps only the page and the route of view.url and view.referrer", () => {
      const beforeSend = buildBeforeSend(() => true);
      const page = "https://app.asar/.webpack/index.html";
      const event = {
        view: {
          url: `${page}?theme=dark&appDirname=%2Fopt%2Fexample#/account/js:2:bitcoin:xpubExample1:segwit`,
          referrer: `${page}?theme=dark#/cryptos`,
        },
      };
      beforeSend(event, undefined);
      expect(event.view).toEqual({
        url: `${page}#/account/[redacted]`,
        referrer: `${page}#/cryptos`,
      });
    });

    it("scrubs a view while the user opted out, as the SDK still sends the views it cannot drop", () => {
      const anonymizer = jest.requireMock("~/datadog/anonymizer").default;
      const beforeSend = buildBeforeSend(() => false);
      const page = "https://app.asar/.webpack/index.html";
      const event = {
        type: "view",
        view: {
          url: `${page}?appDirname=%2Fopt%2Fexample#/settings`,
          referrer: `${page}?appDirname=%2Fopt%2Fexample#/account/js:2:bitcoin:xpubExample1:segwit`,
        },
      };
      expect(beforeSend(event, undefined)).toBe(false);
      expect(anonymizer.filepathRecursiveReplacer).toHaveBeenCalledWith(event);
      expect(event.view).toEqual({
        url: `${page}#/settings`,
        referrer: `${page}#/account/[redacted]`,
      });
    });

    it("blanks the strings of a view it cannot scrub, keeping its schema fields", () => {
      const anonymizer = jest.requireMock("~/datadog/anonymizer").default;
      jest.mocked(anonymizer.filepathRecursiveReplacer).mockImplementationOnce(() => {
        throw new Error("anonymizer failed");
      });
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        type: "view",
        view: { id: "view-id", url: "file:///home/someone/app/index.html#/settings" },
        context: { route: "settings" },
      };
      expect(beforeSend(event, undefined)).toBe(false);
      expect(event).toEqual({
        type: "view",
        view: { id: "view-id", url: "" },
        context: { route: "" },
      });
    });

    it("redacts account ids and extended keys from the text of an error", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        type: "error",
        error: {
          message: `no address for ${ACCOUNT_ID}`,
          stack: `Error: invalid key ${EXTENDED_KEY}\n    at sync (webpack-internal:///./sync.ts:1:2)`,
          handling_stack: `Error: ${ACCOUNT_ID}`,
        },
      };
      expect(beforeSend(event, undefined)).toBe(true);
      expect(event.error).toEqual({
        message: `no address for ${REDACTED_ACCOUNT_ID}`,
        stack: "Error: invalid key [redacted]\n    at sync (webpack-internal:///./sync.ts:1:2)",
        handling_stack: `Error: ${REDACTED_ACCOUNT_ID}`,
      });
    });

    it.each([
      ["message", { message: `invalid key ${EXTENDED_KEY}` }],
      ["stack", { message: "sync failed", stack: `Error: ${ACCOUNT_ID}` }],
    ])("drops a RUM error with an identifier in the %s of a cause", (_, cause) => {
      const beforeSend = buildBeforeSend(() => true);
      const event = { type: "error", error: { message: "failed", causes: [cause] } };
      expect(beforeSend(event, undefined)).toBe(false);
    });

    it("keeps a RUM error whose causes hold no identifier", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        type: "error",
        error: { message: "failed", causes: [{ message: "timeout", stack: "Error: timeout" }] },
      };
      expect(beforeSend(event, undefined)).toBe(true);
    });

    it("redacts the message, the error and its causes in a log", () => {
      const beforeSend = buildBeforeSend(() => true);
      const event = {
        message: `sync of ${ACCOUNT_ID} failed`,
        error: {
          message: `invalid key ${EXTENDED_KEY}`,
          causes: [{ message: ACCOUNT_ID, stack: `Error: ${ACCOUNT_ID}` }],
        },
      };
      expect(beforeSend(event, undefined)).toBe(true);
      expect(event).toEqual(
        expect.objectContaining({
          message: `sync of ${REDACTED_ACCOUNT_ID} failed`,
          error: {
            message: "invalid key [redacted]",
            causes: [{ message: REDACTED_ACCOUNT_ID, stack: `Error: ${REDACTED_ACCOUNT_ID}` }],
          },
        }),
      );
    });

    it("still drops an event whose error message is on the ignore list, once scrubbed", () => {
      const anonymizer = jest.requireMock("~/datadog/anonymizer").default;
      const beforeSend = buildBeforeSend(() => true);
      const event = { error: { message: "IGNORE_ME please" } };
      expect(beforeSend(event, undefined)).toBe(false);
      expect(anonymizer.filepathRecursiveReplacer).toHaveBeenCalledWith(event);
    });
  });

  describe("rewriteAsarUrls", () => {
    it("rewrites a raw Windows main-process asar frame, normalizing its separators", () => {
      const input =
        "at f (C:\\Users\\a\\AppData\\Local\\Programs\\ledger-live-desktop\\resources\\app.asar\\.webpack\\main.bundle.js:1:2)";
      expect(rewriteAsarUrls(input)).toBe("at f (https://app.asar/.webpack/main.bundle.js:1:2)");
    });

    it("rewrites a parenthesized file:// asar frame into https://app.asar/", () => {
      const input =
        "at E0 (file:///Applications/Ledger%20Wallet%20Beta.app/Contents/Resources/app.asar/.webpack/renderer.bundle.js:8166:265)";
      expect(rewriteAsarUrls(input)).toBe(
        "at E0 (https://app.asar/.webpack/renderer.bundle.js:8166:265)",
      );
    });

    it("rewrites the Datadog-normalized '@' frame shape", () => {
      const input =
        "at E0 @ file:///Applications/Ledger%20Wallet%20Beta.app/Contents/Resources/app.asar/.webpack/renderer.bundle.js:8166:265";
      expect(rewriteAsarUrls(input)).toBe(
        "at E0 @ https://app.asar/.webpack/renderer.bundle.js:8166:265",
      );
    });

    it("rewrites windows-style file:// asar urls", () => {
      const input =
        "at fn (file:///C:/Users/me/AppData/Local/Programs/ledger-live-desktop/resources/app.asar/.webpack/main.bundle.js:42:7)";
      expect(rewriteAsarUrls(input)).toBe("at fn (https://app.asar/.webpack/main.bundle.js:42:7)");
    });

    it("leaves non-asar urls untouched", () => {
      const input = "at fn (webpack-internal:///./src/renderer/Default.tsx:253:11)";
      expect(rewriteAsarUrls(input)).toBe(input);
    });

    it("does not match the .app bundle suffix", () => {
      const input = "file:///Applications/Ledger%20Wallet%20Beta.app/Contents/Info.plist";
      expect(rewriteAsarUrls(input)).toBe(input);
    });

    it("rewrites a raw main-process bundle path with literal spaces (parenthesized frame)", () => {
      const input =
        "    at IpcMainImpl.<anonymous> (/Applications/Ledger Wallet Beta.app/Contents/Resources/app.asar/.webpack/main.bundle.js:81:104232)";
      expect(rewriteAsarUrls(input)).toBe(
        "    at IpcMainImpl.<anonymous> (https://app.asar/.webpack/main.bundle.js:81:104232)",
      );
    });

    it("rewrites a raw bare (anonymous) main-process bundle frame", () => {
      const input =
        "    at /Applications/Ledger Wallet Beta.app/Contents/Resources/app.asar/.webpack/main.bundle.js:1:2";
      expect(rewriteAsarUrls(input)).toBe("    at https://app.asar/.webpack/main.bundle.js:1:2");
    });

    it("rewrites third-party asar frames (node_modules) too, dropping the local prefix", () => {
      const input =
        "    at /Applications/Ledger Wallet Beta.app/Contents/Resources/app.asar/node_modules/dd-trace/packages/datadog-instrumentations/src/electron.js:73:47";
      expect(rewriteAsarUrls(input)).toBe(
        "    at https://app.asar/node_modules/dd-trace/packages/datadog-instrumentations/src/electron.js:73:47",
      );
    });

    it("leaves node: internal frames untouched", () => {
      const input = "    at node:diagnostics_channel:374:23";
      expect(rewriteAsarUrls(input)).toBe(input);
    });

    it("does not clobber the function name of a named frame", () => {
      const input =
        "    at IpcMainImpl.emit (/Applications/Ledger Wallet.app/Contents/Resources/app.asar/.webpack/main.bundle.js:1:2)";
      expect(rewriteAsarUrls(input)).toContain("at IpcMainImpl.emit (https://app.asar/");
    });
  });

  describe("toDatadogStackFrames", () => {
    it("leaves message lines starting with 'at' alone, as they carry no location", () => {
      const stack = "Error: Failed:\n  at least 2 inputs (required)\n    at run (/app/main.js:1:2)";
      expect(toDatadogStackFrames(stack)).toBe(
        "Error: Failed:\n  at least 2 inputs (required)\n    at run @ /app/main.js:1:2",
      );
    });

    it("converts a named parenthesized frame to the @ shape", () => {
      const input =
        "    at IpcMainImpl.<anonymous> (https://app.asar/.webpack/main.bundle.js:82:104341)";
      expect(toDatadogStackFrames(input)).toBe(
        "    at IpcMainImpl.<anonymous> @ https://app.asar/.webpack/main.bundle.js:82:104341",
      );
    });

    it("converts a bare anonymous frame to the @ shape with <anonymous>", () => {
      const input = "    at node:diagnostics_channel:374:23";
      expect(toDatadogStackFrames(input)).toBe(
        "    at <anonymous> @ node:diagnostics_channel:374:23",
      );
    });

    it("keeps the error header and other non-frame lines untouched", () => {
      const input = "Error: CrashTestMain\n    at run (node:diagnostics_channel:168:14)";
      expect(toDatadogStackFrames(input)).toBe(
        "Error: CrashTestMain\n    at run @ node:diagnostics_channel:168:14",
      );
    });

    it("is idempotent: leaves frames already in @ shape alone", () => {
      const input = "    at E0 @ https://app.asar/.webpack/renderer.bundle.js:8166:265";
      expect(toDatadogStackFrames(input)).toBe(input);
    });

    it("uses the outer parens on a nested eval frame, not the first nested one", () => {
      const input = "    at eval (eval at <anonymous> (file:///app.js:1:1), <anonymous>:1:1)";
      expect(toDatadogStackFrames(input)).toBe(
        "    at eval @ eval at <anonymous> (file:///app.js:1:1), <anonymous>:1:1",
      );
    });

    it("handles a full main-process stack", () => {
      const input = [
        "Error: CrashTestMain",
        "    at IpcMainImpl.<anonymous> (https://app.asar/.webpack/main.bundle.js:82:104341)",
        "    at run (node:diagnostics_channel:168:14)",
        "    at node:diagnostics_channel:374:23",
      ].join("\n");
      expect(toDatadogStackFrames(input)).toBe(
        [
          "Error: CrashTestMain",
          "    at IpcMainImpl.<anonymous> @ https://app.asar/.webpack/main.bundle.js:82:104341",
          "    at run @ node:diagnostics_channel:168:14",
          "    at <anonymous> @ node:diagnostics_channel:374:23",
        ].join("\n"),
      );
    });
  });
});
