import { BrowserWindow, app, ipcMain, session, webContents } from "electron";
import { closeTrackedWebviewDevTools, setupWebviewHandlers } from "./webviewHandlers";
import {
  UNRESTRICTED_ORIGINS,
  serializeAllowedOrigins,
  serializeDomainCheckReport,
} from "~/bridge/webviewAllowedOrigins";
import { CHANNELS } from "~/bridge/contract";
import { serializeWebviewPolicy } from "~/bridge/webviewPolicy";
import { openURL } from "./openURL";
import { overrideUserAgent } from "./browserUserAgent";

jest.mock("./openURL", () => ({ openURL: jest.fn() }));
jest.mock("./browserUserAgent", () => ({
  loadUserAgentMetadata: jest.fn(),
  overrideUserAgent: jest.fn(),
}));

jest.mock("electron", () => ({
  BrowserWindow: Object.assign(
    jest.fn().mockImplementation(() => {
      const listeners = new Map<string, Array<(...args: unknown[]) => void>>();
      let destroyed = false;
      return {
        webContents: {
          id: 500,
          on: jest.fn((name: string, listener: (...args: unknown[]) => void) => {
            listeners.set(name, [...(listeners.get(name) ?? []), listener]);
          }),
          setUserAgent: jest.fn(),
          setWindowOpenHandler: jest.fn(),
          listeners,
        },
        once: jest.fn((name: string, listener: (...args: unknown[]) => void) => {
          listeners.set(`window:${name}`, [listener]);
        }),
        isDestroyed: jest.fn(() => destroyed),
        close: jest.fn(),
        destroy: jest.fn(() => {
          destroyed = true;
          for (const listener of listeners.get("window:closed") ?? []) listener();
        }),
      };
    }),
    { fromWebContents: jest.fn(() => null) },
  ),
  app: {
    on: jest.fn(),
    getVersion: jest.fn(() => "2.130.0"),
  },
  ipcMain: {
    on: jest.fn(),
  },
  session: {
    defaultSession: {
      setPermissionRequestHandler: jest.fn(),
      webRequest: {
        onHeadersReceived: jest.fn(),
        onBeforeRequest: jest.fn(),
      },
    },
  },
  webContents: {
    getAllWebContents: jest.fn(() => []),
    fromFrame: jest.fn(),
  },
}));

type WebContentsCreatedHandler = (event: Electron.Event, contents: Electron.WebContents) => void;
type SchemeGuard = (event: Electron.Event<{ url: string }>) => void;
type ContentsListener = (...args: unknown[]) => void;

const makeDevToolsContents = () => ({
  getType: jest.fn(() => "remote"),
  getURL: jest.fn(() => "devtools://devtools/bundled/inspector.html"),
  getTitle: jest.fn(() => "DevTools"),
  isDestroyed: jest.fn(() => false),
  close: jest.fn(),
  on: jest.fn(),
  once: jest.fn(),
});

const makeWindow = () => ({
  getType: jest.fn(() => "window"),
  on: jest.fn(),
  send: jest.fn(),
  isDestroyed: jest.fn(() => false),
});

type Embedder = ReturnType<typeof makeWindow>;

const makeOwner = (id: number, type: string, devToolsWebContents: unknown) => ({
  id,
  getType: jest.fn(() => type),
  isDestroyed: jest.fn(() => false),
  devToolsWebContents,
});

const getBeforeRequest = () =>
  jest.mocked(session.defaultSession.webRequest.onBeforeRequest).mock.calls[0] as unknown as [
    Electron.WebRequestFilter,
    (
      details: {
        url: string;
        resourceType: string;
        method?: string;
        uploadData?: Electron.UploadData[];
        webContents?: {
          id: number;
          getType: () => string;
          hostWebContents?: { isDestroyed: () => boolean; send: jest.Mock };
        };
      },
      callback: jest.Mock,
    ) => void,
  ];

const makeGuest = (id: number, hostWebContents?: Embedder) => ({
  id,
  hostWebContents,
  getType: jest.fn(() => "webview"),
  on: jest.fn(),
  once: jest.fn(),
  setWindowOpenHandler: jest.fn(),
  loadURL: jest.fn(() => Promise.resolve()),
});

type Guest = ReturnType<typeof makeGuest>;

describe("setupWebviewHandlers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete (globalThis as typeof globalThis & { __ledgerLiveWebviewHandlersSetup__?: boolean })
      .__ledgerLiveWebviewHandlersSetup__;
  });

  const getWebContentsCreatedHandler = () =>
    (jest.mocked(app.on) as jest.Mock).mock.calls.find(
      ([eventName]) => eventName === "web-contents-created",
    )?.[1] as WebContentsCreatedHandler | undefined;

  it("registers its one-time listeners during setup", () => {
    setupWebviewHandlers(["ledgerlive"]);

    expect(jest.mocked(app.on)).toHaveBeenCalledWith("session-created", expect.any(Function));
    expect(jest.mocked(app.on)).toHaveBeenCalledWith("web-contents-created", expect.any(Function));
    expect(jest.mocked(session.defaultSession.webRequest.onHeadersReceived)).toHaveBeenCalledWith(
      expect.any(Function),
    );
  });

  it("cancels file frame loads from webview guests only", () => {
    setupWebviewHandlers(["ledgerlive"]);

    const [filter, listener] = getBeforeRequest();
    const callback = jest.fn();

    listener(
      {
        url: "file:///etc/hosts",
        resourceType: "subFrame",
        webContents: { id: 7, getType: () => "webview" },
      },
      callback,
    );
    listener(
      {
        url: "file:///etc/hosts",
        resourceType: "mainFrame",
        webContents: { id: 1, getType: () => "window" },
      },
      callback,
    );

    expect(filter).toEqual({
      urls: ["<all_urls>"],
      types: ["mainFrame", "subFrame", "xhr", "ping"],
    });
    expect(callback.mock.calls).toEqual([[{ cancel: true }], [{}]]);
  });

  it("forwards Segment POST analytics events from webview guests to their embedder", () => {
    setupWebviewHandlers(["https", "http"]);

    const [, listener] = getBeforeRequest();
    const send = jest.fn();
    const callback = jest.fn();

    listener(
      {
        url: "https://api.segment.io/v1/t",
        method: "POST",
        resourceType: "xhr",
        uploadData: [
          {
            bytes: Buffer.from(
              JSON.stringify({
                event: "Swap Clicked",
                properties: { provider: "changelly" },
                timestamp: "2026-01-01T10:00:00.000Z",
              }),
              "utf8",
            ),
          },
        ],
        webContents: {
          id: 99,
          getType: () => "webview",
          hostWebContents: { isDestroyed: () => false, send },
        },
      },
      callback,
    );

    expect(callback).toHaveBeenCalledWith({});
    expect(send).toHaveBeenCalledWith(CHANNELS.webviewAnalyticsEvent, {
      eventName: "Swap Clicked",
      eventProperties: { provider: "changelly" },
      manifestId: "unknown",
      timestamp: Date.parse("2026-01-01T10:00:00.000Z"),
    });
  });

  describe("manifest origin enforcement", () => {
    type AttachHandler = (
      event: { preventDefault: jest.Mock },
      webPreferences: Electron.WebPreferences,
      params: Record<string, string>,
    ) => void;

    // Mirrors Electron's createGuest: `will-attach-webview` on the embedder, then
    // `web-contents-created` for the guest, synchronously.
    const attachGuest = (
      webpreferences: string | undefined,
      { id = 7, src = "https://app.example.com" } = {},
    ): Guest => {
      const embedder = makeWindow();
      getWebContentsCreatedHandler()?.(
        {} as Electron.Event,
        embedder as unknown as Electron.WebContents,
      );
      const attach = embedder.on.mock.calls.find(
        ([eventName]) => eventName === "will-attach-webview",
      )?.[1] as AttachHandler;

      const webPreferences = Object.fromEntries(
        (webpreferences ?? "")
          .split(",")
          .filter(Boolean)
          .map(entry => entry.split("=")),
      ) as Electron.WebPreferences;
      const preventDefault = jest.fn();
      attach({ preventDefault }, webPreferences, { src });
      if (preventDefault.mock.calls.length > 0) return makeGuest(id, embedder);

      const guest = makeGuest(id, embedder);
      getWebContentsCreatedHandler()?.(
        {} as Electron.Event,
        guest as unknown as Electron.WebContents,
      );
      return guest;
    };

    const requestMainFrame = (guest: Guest, url: string) => {
      const [, listener] = getBeforeRequest();
      const callback = jest.fn();
      listener({ url, resourceType: "mainFrame", webContents: guest }, callback);
      return callback.mock.calls[0][0];
    };

    const getGuestListeners = (guest: Guest, eventName: string) =>
      guest.on.mock.calls
        .filter(([name]) => name === eventName)
        .map(([, listener]) => listener as ContentsListener);

    const emitWillEvent = (guest: Guest, eventName: string, url: string, isMainFrame = true) => {
      const preventDefault = jest.fn();
      for (const listener of getGuestListeners(guest, eventName)) {
        listener({ url, isMainFrame, preventDefault });
      }
      return preventDefault;
    };

    const emitDidFrameNavigate = (guest: Guest, url: string, isMainFrame = true) => {
      for (const listener of getGuestListeners(guest, "did-frame-navigate")) {
        listener({}, url, 200, "OK", isMainFrame, 1, 1);
      }
    };

    const domains = serializeAllowedOrigins(["https://app.example.com"]);

    beforeEach(() => {
      setupWebviewHandlers(["ledgerlive"]);
    });

    it("lets main-frame loads through only on the manifest origins", () => {
      const guest = attachGuest(`nativeWindowOpen=no,${domains}`);

      expect(requestMainFrame(guest, "https://app.example.com/path")).toEqual({});
      expect(requestMainFrame(guest, "ledgerlive://discover")).toEqual({});
      expect(requestMainFrame(guest, "https://evil.com/")).toEqual({ cancel: true });
      expect(requestMainFrame(guest, "http://app.example.com/")).toEqual({ cancel: true });
    });

    it("does not check subframe loads against the manifest origins", () => {
      const guest = attachGuest(domains);
      const [, listener] = getBeforeRequest();
      const callback = jest.fn();

      listener(
        { url: "https://3ds.bank.example/", resourceType: "subFrame", webContents: guest },
        callback,
      );

      expect(callback).toHaveBeenCalledWith({});
    });

    it("fails closed for a guest attached without allowed origins", () => {
      const guest = attachGuest("nativeWindowOpen=no");

      expect(requestMainFrame(guest, "https://app.example.com/")).toEqual({ cancel: true });
    });

    it("fails closed for a guest whose attach was blocked", () => {
      attachGuest(domains, { src: "file:///etc/hosts" });
      const guest = makeGuest(8);
      getWebContentsCreatedHandler()?.(
        {} as Electron.Event,
        guest as unknown as Electron.WebContents,
      );

      expect(requestMainFrame(guest, "https://app.example.com/")).toEqual({ cancel: true });
    });

    it("binds origins to the guest they were attached with", () => {
      const first = attachGuest(domains, { id: 7 });
      const second = attachGuest(serializeAllowedOrigins(["https://other.example"]), { id: 8 });

      expect(requestMainFrame(first, "https://other.example/")).toEqual({ cancel: true });
      expect(requestMainFrame(second, "https://other.example/")).toEqual({});
      expect(requestMainFrame(second, "https://app.example.com/")).toEqual({ cancel: true });
    });

    it("allows any web origin when the domain check is off", () => {
      const guest = attachGuest(serializeAllowedOrigins(UNRESTRICTED_ORIGINS));

      expect(requestMainFrame(guest, "https://evil.com/")).toEqual({});
    });

    it("forgets a guest's origins once it is destroyed", () => {
      const guest = attachGuest(domains);
      const destroyed = guest.once.mock.calls.find(([name]) => name === "destroyed")?.[1];

      destroyed();

      expect(requestMainFrame(guest, "https://app.example.com/")).toEqual({ cancel: true });
    });

    describe("violation reports", () => {
      const report = serializeDomainCheckReport({
        manifestId: "swap",
        domains: ["https://*", "https://app.example.com"],
      });

      const sentViolations = (guest: Guest) =>
        (guest.hostWebContents?.send.mock.calls ?? []).map(([channel, violation]) => {
          expect(channel).toBe(CHANNELS.webviewDomainCheckViolation);
          return violation;
        });

      const violation = (outcome: string, origin = "https://evil.com") => ({
        origin,
        manifestId: "swap",
        appVersion: "2.130.0",
        platform: "desktop",
        frameType: "main_frame",
        kind: "navigation",
        outcome,
      });

      it("reports a blocked main-frame load with its origin only", () => {
        const guest = attachGuest(`${domains},${report}`);

        requestMainFrame(guest, "https://evil.com/send?address=0xabc#secret");

        expect(sentViolations(guest)).toEqual([violation("blocked")]);
      });

      it("reports what the strict domains would block while the check is off", () => {
        const guest = attachGuest(`${serializeAllowedOrigins(UNRESTRICTED_ORIGINS)},${report}`);

        expect(requestMainFrame(guest, "https://evil.com/path")).toEqual({});
        requestMainFrame(guest, "https://app.example.com/path");
        requestMainFrame(guest, "ledgerlive://discover");
        requestMainFrame(guest, "about:blank");

        expect(sentViolations(guest)).toEqual([violation("would_block")]);
      });

      it("reports what the strict domains would block while the check is on", () => {
        const guest = attachGuest(
          `${serializeAllowedOrigins(["https://*", "https://app.example.com"])},${report}`,
        );

        expect(requestMainFrame(guest, "https://evil.com/")).toEqual({});

        expect(sentViolations(guest)).toEqual([violation("would_block")]);
      });

      it("forwards every violation: the embedder deduplicates what Datadog records", () => {
        const guest = attachGuest(`${domains},${report}`);

        requestMainFrame(guest, "https://evil.com/a");
        requestMainFrame(guest, "https://evil.com/b");
        requestMainFrame(guest, "https://other.com/");

        expect(sentViolations(guest)).toEqual([
          violation("blocked"),
          violation("blocked"),
          violation("blocked", "https://other.com"),
        ]);
      });

      it("reports a blocked main frame without a manifest id when none was sent", () => {
        const guest = attachGuest(domains);

        requestMainFrame(guest, "https://evil.com/");

        expect(sentViolations(guest)).toEqual([{ ...violation("blocked"), manifestId: "unknown" }]);
      });

      it("does not report what is allowed when no report context was sent", () => {
        const guest = attachGuest(serializeAllowedOrigins(UNRESTRICTED_ORIGINS));

        requestMainFrame(guest, "https://evil.com/");

        expect(sentViolations(guest)).toEqual([]);
      });

      it.each(["will-navigate", "will-redirect"])("reports a main frame cancelled on %s", event => {
        const guest = attachGuest(`${domains},${report}`);

        emitWillEvent(guest, event, "https://evil.com/next");

        expect(sentViolations(guest)).toEqual([violation("blocked")]);
      });

      it("reports a disallowed main-frame commit", () => {
        const guest = attachGuest(`${domains},${report}`);

        emitDidFrameNavigate(guest, "https://evil.com/");

        expect(sentViolations(guest)).toEqual([violation("blocked")]);
      });

      it("reports a commit the strict domains would block", () => {
        const guest = attachGuest(`${serializeAllowedOrigins(UNRESTRICTED_ORIGINS)},${report}`);

        emitDidFrameNavigate(guest, "https://evil.com/");

        expect(guest.loadURL).not.toHaveBeenCalled();
        expect(sentViolations(guest)).toEqual([violation("would_block")]);
      });

      it("does not report subframes", () => {
        const guest = attachGuest(`${domains},${report}`);
        const [, listener] = getBeforeRequest();

        listener(
          { url: "https://3ds.bank.example/", resourceType: "subFrame", webContents: guest },
          jest.fn(),
        );
        emitDidFrameNavigate(guest, "https://3ds.bank.example/", false);

        expect(sentViolations(guest)).toEqual([]);
      });

      it("drops a report once the embedder is gone", () => {
        const guest = attachGuest(`${domains},${report}`);
        guest.hostWebContents?.isDestroyed.mockReturnValue(true);

        requestMainFrame(guest, "https://evil.com/");

        expect(sentViolations(guest)).toEqual([]);
      });
    });

    it.each(["will-navigate", "will-redirect"])(
      "cancels %s early for a main frame leaving the manifest origins",
      eventName => {
        const guest = attachGuest(domains);

        expect(emitWillEvent(guest, eventName, "https://evil.com/")).toHaveBeenCalled();
        expect(
          emitWillEvent(guest, eventName, "https://app.example.com/next"),
        ).not.toHaveBeenCalled();
        expect(emitWillEvent(guest, eventName, "https://evil.com/", false)).not.toHaveBeenCalled();
      },
    );

    describe("bridge messages", () => {
      beforeEach(() => {
        jest.spyOn(console, "warn").mockImplementation(() => {});
      });

      afterEach(() => {
        jest.mocked(console.warn).mockRestore();
      });

      type BridgeListener = (
        event: { sender: unknown; senderFrame: unknown },
        channel: unknown,
        message: unknown,
      ) => void;

      const sendBridgeMessage = (
        guest: Guest,
        {
          origin = "https://app.example.com",
          isMainFrame = true,
          channel = "webviewToParent" as unknown,
        } = {},
      ) => {
        const listener = jest
          .mocked(ipcMain.on)
          .mock.calls.find(([name]) => name === CHANNELS.webviewBridgeMessage)?.[1] as
          | BridgeListener
          | undefined;
        const embedder = { send: jest.fn(), isDestroyed: () => false };
        listener?.(
          {
            sender: { ...guest, hostWebContents: embedder },
            senderFrame: { origin, parent: isMainFrame ? null : {} },
          },
          channel,
          "payload",
        );
        return embedder.send;
      };

      it("hands the guest main frame's messages to the embedder, tagged with its origin", () => {
        const guest = attachGuest(domains);

        expect(sendBridgeMessage(guest, { channel: "dappToParent" })).toHaveBeenCalledWith(
          CHANNELS.webviewBridgeMessage,
          {
            guestId: 7,
            origin: "https://app.example.com",
            channel: "dappToParent",
            message: "payload",
          },
        );
      });

      it("drops messages from a subframe, even on an allowed origin", () => {
        const guest = attachGuest(domains);

        expect(sendBridgeMessage(guest, { isMainFrame: false })).not.toHaveBeenCalled();
      });

      it("drops messages from a main frame outside the manifest origins", () => {
        const guest = attachGuest(domains);

        expect(sendBridgeMessage(guest, { origin: "https://evil.com" })).not.toHaveBeenCalled();
        expect(sendBridgeMessage(guest, { origin: "null" })).not.toHaveBeenCalled();
        expect(console.warn).toHaveBeenCalledWith(expect.any(String), {
          origin: "https://evil.com",
          isMainFrame: true,
        });
      });

      it("drops messages from a guest without allowed origins", () => {
        const guest = attachGuest("nativeWindowOpen=no");

        expect(sendBridgeMessage(guest)).not.toHaveBeenCalled();
      });

      it("drops messages on an unknown channel or from a non-webview sender", () => {
        const guest = attachGuest(domains);
        const window = { ...makeGuest(9), getType: jest.fn(() => "window") };

        expect(sendBridgeMessage(guest, { channel: "openWindow" })).not.toHaveBeenCalled();
        expect(sendBridgeMessage(window)).not.toHaveBeenCalled();
      });

      describe("report-only check of accepted senders", () => {
        const report = serializeDomainCheckReport({
          manifestId: "swap",
          domains: ["https://*", "https://app.example.com"],
        });

        const bridgeViolations = (guest: Guest) =>
          (guest.hostWebContents?.send.mock.calls ?? [])
            .filter(([channel]) => channel === CHANNELS.webviewDomainCheckViolation)
            .map(([, violation]) => violation);

        it.each([
          ["on", serializeAllowedOrigins(["https://*", "https://app.example.com"])],
          ["off", serializeAllowedOrigins(UNRESTRICTED_ORIGINS)],
        ])(
          "reports a sender outside the strict manifest domains with the check %s",
          (_, origins) => {
            const guest = attachGuest(`${origins},${report}`);

            expect(sendBridgeMessage(guest, { origin: "https://evil.com" })).toHaveBeenCalled();
            sendBridgeMessage(guest, { origin: "https://app.example.com" });

            expect(bridgeViolations(guest)).toEqual([
              {
                origin: "https://evil.com",
                manifestId: "swap",
                appVersion: "2.130.0",
                platform: "desktop",
                frameType: "main_frame",
                kind: "bridge",
                outcome: "would_block",
              },
            ]);
          },
        );

        it.each([
          ["a main frame on a disallowed origin", { origin: "https://evil.com" }, "main_frame"],
          [
            "a subframe on a disallowed origin",
            { origin: "https://evil.com", isMainFrame: false },
            "sub_frame",
          ],
          [
            "a subframe on an allowed origin",
            { origin: "https://app.example.com", isMainFrame: false },
            "sub_frame",
          ],
        ])("reports %s as dropped", (_, sender, frameType) => {
          const guest = attachGuest(`${domains},${report}`);

          expect(sendBridgeMessage(guest, sender)).not.toHaveBeenCalled();

          expect(bridgeViolations(guest)).toEqual([
            {
              origin: sender.origin,
              manifestId: "swap",
              appVersion: "2.130.0",
              platform: "desktop",
              frameType,
              kind: "bridge",
              outcome: "dropped",
            },
          ]);
        });
      });

      it("answers any main-frame web origin when the domain check is off", () => {
        const guest = attachGuest(serializeAllowedOrigins(UNRESTRICTED_ORIGINS));

        expect(sendBridgeMessage(guest, { origin: "https://evil.com" })).toHaveBeenCalled();
        expect(
          sendBridgeMessage(guest, { origin: "https://evil.com", isMainFrame: false }),
        ).not.toHaveBeenCalled();
      });
    });

    it("sends a guest that committed a disallowed main frame to about:blank", () => {
      const guest = attachGuest(domains);

      emitDidFrameNavigate(guest, "https://app.example.com/");
      emitDidFrameNavigate(guest, "https://evil.com/", false);
      expect(guest.loadURL).not.toHaveBeenCalled();

      emitDidFrameNavigate(guest, "https://evil.com/");
      expect(guest.loadURL).toHaveBeenCalledWith("about:blank");

      emitDidFrameNavigate(guest, "about:blank");
      expect(guest.loadURL).toHaveBeenCalledTimes(1);
    });
  });

  describe("will-attach-webview", () => {
    type AttachHandler = (
      event: { preventDefault: jest.Mock },
      webPreferences: Electron.WebPreferences,
      params: Record<string, string>,
    ) => void;

    const getAttachHandler = (embedder: ReturnType<typeof makeWindow>) =>
      embedder.on.mock.calls.find(
        ([eventName]) => eventName === "will-attach-webview",
      )?.[1] as AttachHandler;

    it("guards windows that exist at setup and windows created later", () => {
      const existing = makeWindow();
      const created = makeWindow();
      jest
        .mocked(webContents.getAllWebContents)
        .mockReturnValueOnce([existing as unknown as Electron.WebContents]);

      setupWebviewHandlers(["ledgerlive"]);
      getWebContentsCreatedHandler()?.(
        {} as Electron.Event,
        created as unknown as Electron.WebContents,
      );

      expect(getAttachHandler(existing)).toBeDefined();
      expect(getAttachHandler(created)).toBeDefined();
    });

    it("blocks a disallowed src and pins the preferences of an allowed one", () => {
      const embedder = makeWindow();
      jest
        .mocked(webContents.getAllWebContents)
        .mockReturnValueOnce([embedder as unknown as Electron.WebContents]);
      setupWebviewHandlers(["ledgerlive"]);
      const handler = getAttachHandler(embedder);

      const blocked = { preventDefault: jest.fn() };
      handler(blocked, {}, { src: "file:///etc/hosts" });

      const allowed = { preventDefault: jest.fn() };
      const webPreferences: Electron.WebPreferences = { nodeIntegration: true, sandbox: false };
      handler(allowed, webPreferences, { src: "https://example.com" });

      expect(blocked.preventDefault).toHaveBeenCalled();
      expect(allowed.preventDefault).not.toHaveBeenCalled();
      expect(webPreferences).toMatchObject({ nodeIntegration: false, sandbox: true });
    });
  });

  it("attaches will-navigate, will-redirect and will-frame-navigate handlers for webview contents", () => {
    setupWebviewHandlers(["ledgerlive"]);

    const webContentsCreatedHandler = getWebContentsCreatedHandler();
    const guestContents = {
      id: 7,
      getType: jest.fn(() => "webview"),
      on: jest.fn(),
      once: jest.fn(),
      setWindowOpenHandler: jest.fn(),
    };

    webContentsCreatedHandler?.(
      {} as Electron.Event,
      guestContents as unknown as Electron.WebContents,
    );

    expect(guestContents.on).toHaveBeenCalledWith("will-navigate", expect.any(Function));
    expect(guestContents.on).toHaveBeenCalledWith("will-redirect", expect.any(Function));
    expect(guestContents.on).toHaveBeenCalledWith("will-frame-navigate", expect.any(Function));
  });

  it.each(["will-navigate", "will-redirect", "will-frame-navigate"])(
    "prevents %s for disallowed schemes",
    eventName => {
      setupWebviewHandlers(["ledgerlive"]);

      const webContentsCreatedHandler = getWebContentsCreatedHandler();
      const guestContents = {
        id: 7,
        getType: jest.fn(() => "webview"),
        on: jest.fn(),
        once: jest.fn(),
        setWindowOpenHandler: jest.fn(),
      };

      webContentsCreatedHandler?.(
        {} as Electron.Event,
        guestContents as unknown as Electron.WebContents,
      );

      const schemeGuard = (jest.mocked(guestContents.on) as jest.Mock).mock.calls.find(
        ([registeredEventName]) => registeredEventName === eventName,
      )?.[1] as SchemeGuard | undefined;
      const preventDefault = jest.fn();

      schemeGuard?.({
        url: "itms-apps://itunes.apple.com/app/id1234",
        defaultPrevented: false,
        preventDefault,
      } as unknown as Electron.Event<{ url: string }>);

      expect(preventDefault).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["will-navigate", "will-redirect", "will-frame-navigate"])(
    "allows %s for supported schemes",
    eventName => {
      setupWebviewHandlers(["ledgerlive"]);

      const webContentsCreatedHandler = getWebContentsCreatedHandler();
      const guestContents = {
        id: 7,
        getType: jest.fn(() => "webview"),
        on: jest.fn(),
        once: jest.fn(),
        setWindowOpenHandler: jest.fn(),
      };

      webContentsCreatedHandler?.(
        {} as Electron.Event,
        guestContents as unknown as Electron.WebContents,
      );

      const schemeGuard = (jest.mocked(guestContents.on) as jest.Mock).mock.calls.find(
        ([registeredEventName]) => registeredEventName === eventName,
      )?.[1] as SchemeGuard | undefined;
      const preventDefault = jest.fn();

      schemeGuard?.({
        url: "ledgerlive://discover",
        defaultPrevented: false,
        preventDefault,
      } as unknown as Electron.Event<{ url: string }>);

      expect(preventDefault).not.toHaveBeenCalled();
    },
  );
});

describe("guest DevTools tracking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(webContents.getAllWebContents).mockReturnValue([]);
    delete (globalThis as typeof globalThis & { __ledgerLiveWebviewHandlersSetup__?: boolean })
      .__ledgerLiveWebviewHandlersSetup__;
  });

  const getWebContentsCreatedHandler = () =>
    (jest.mocked(app.on) as jest.Mock).mock.calls.find(
      ([eventName]) => eventName === "web-contents-created",
    )?.[1] as WebContentsCreatedHandler | undefined;

  const getListener = (contents: { on: jest.Mock; once: jest.Mock }, eventName: string) => {
    const call =
      contents.on.mock.calls.find(([name]) => name === eventName) ??
      contents.once.mock.calls.find(([name]) => name === eventName);
    return call?.[1] as ContentsListener | undefined;
  };

  // Drops the module-level tracking entry between tests.
  const cleanup = (dt: { on: jest.Mock; once: jest.Mock }) => getListener(dt, "destroyed")?.();

  // Runs the DevTools discovery path.
  const discover = (
    handler: WebContentsCreatedHandler | undefined,
    devtools: ReturnType<typeof makeDevToolsContents>,
  ) => {
    handler?.({} as Electron.Event, devtools as unknown as Electron.WebContents);
    getListener(devtools, "page-title-updated")?.();
  };

  it("tracks a guest's DevTools and closes it on that guest's teardown", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();
    const guest = makeOwner(7, "webview", devtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([guest, devtools] as unknown as Electron.WebContents[]);

    discover(handler, devtools);

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).toHaveBeenCalledTimes(1);

    cleanup(devtools);
  });

  it("does NOT close the main window's own DevTools", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const mainDevtools = makeDevToolsContents();
    const mainWindow = makeOwner(1, "window", mainDevtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([mainWindow, mainDevtools] as unknown as Electron.WebContents[]);

    discover(handler, mainDevtools);

    // A guest teardown (or an app-wide close) must never reach the main window.
    closeTrackedWebviewDevTools(7);
    closeTrackedWebviewDevTools();
    expect(mainDevtools.close).not.toHaveBeenCalled();

    cleanup(mainDevtools);
  });

  it("closes a guest's DevTools without touching another guest's DevTools", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtoolsA = makeDevToolsContents();
    const guestA = makeOwner(7, "webview", devtoolsA);
    const devtoolsB = makeDevToolsContents();
    const guestB = makeOwner(9, "webview", devtoolsB);

    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([guestA, devtoolsA, guestB, devtoolsB] as unknown as Electron.WebContents[]);

    discover(handler, devtoolsA);
    discover(handler, devtoolsB);

    closeTrackedWebviewDevTools(7);
    expect(devtoolsA.close).toHaveBeenCalledTimes(1);
    expect(devtoolsB.close).not.toHaveBeenCalled();

    cleanup(devtoolsA);
    cleanup(devtoolsB);
  });

  it("removes a tracked DevTools entry when its WebContents is destroyed", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();
    const guest = makeOwner(7, "webview", devtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([guest, devtools] as unknown as Electron.WebContents[]);

    discover(handler, devtools);

    // Simulate the DevTools WebContents being destroyed - the entry must be
    // dropped so a later close is a no-op (no leak, no use-after-free close()).
    cleanup(devtools);

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).not.toHaveBeenCalled();
  });

  it("drops a tracked DevTools entry when closing throws during teardown", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();
    devtools.close.mockImplementation(() => {
      throw new Error("Object has been destroyed");
    });
    const guest = makeOwner(7, "webview", devtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([guest, devtools] as unknown as Electron.WebContents[]);

    discover(handler, devtools);

    expect(() => closeTrackedWebviewDevTools(7)).not.toThrow();
    expect(devtools.close).toHaveBeenCalledTimes(1);

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).toHaveBeenCalledTimes(1);

    cleanup(devtools);
  });

  it("ignores DevTools contents when Electron probes throw during discovery", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();
    devtools.getURL.mockImplementation(() => {
      throw new Error("Object has been destroyed");
    });

    expect(() => discover(handler, devtools)).not.toThrow();

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).not.toHaveBeenCalled();

    cleanup(devtools);
  });

  it("retries attribution to a non-webview owner at close time and never closes it", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();

    // Discovery happens with no owner visible yet -> tracked without attribution.
    jest.mocked(webContents.getAllWebContents).mockReturnValue([]);
    discover(handler, devtools);

    // By close time the owner is now visible and turns out to be the main
    // window (non-"webview"): the re-derivation must drop the entry and skip it.
    const mainWindow = makeOwner(1, "window", devtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([mainWindow, devtools] as unknown as Electron.WebContents[]);

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).not.toHaveBeenCalled();

    // Entry was removed, so a subsequent app-wide close is also a no-op.
    closeTrackedWebviewDevTools();
    expect(devtools.close).not.toHaveBeenCalled();

    cleanup(devtools);
  });

  it("retries attribution to another guest at close time and closes only on that guest's teardown", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();

    // Discovery with no owner visible -> tracked without attribution.
    jest.mocked(webContents.getAllWebContents).mockReturnValue([]);
    discover(handler, devtools);

    // At close time attribution resolves to a different, still-alive guest.
    const otherGuest = makeOwner(9, "webview", devtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([otherGuest, devtools] as unknown as Electron.WebContents[]);

    // Closing for the destroyed guest (7) must not touch guest 9's DevTools.
    closeTrackedWebviewDevTools(7);
    expect(devtools.close).not.toHaveBeenCalled();

    // Closing for guest 9 re-derives owner 9 and closes it.
    closeTrackedWebviewDevTools(9);
    expect(devtools.close).toHaveBeenCalledTimes(1);

    cleanup(devtools);
  });

  it("retries attribution to this guest at close time and closes it", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();

    // Discovery with no owner visible -> tracked without attribution.
    jest.mocked(webContents.getAllWebContents).mockReturnValue([]);
    discover(handler, devtools);

    // At close time attribution resolves to the guest being torn down.
    const guest = makeOwner(7, "webview", devtools);
    jest
      .mocked(webContents.getAllWebContents)
      .mockReturnValue([guest, devtools] as unknown as Electron.WebContents[]);

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).toHaveBeenCalledTimes(1);

    cleanup(devtools);
  });

  it("closes a still-unattributed DevTools entry as a safety net", () => {
    setupWebviewHandlers(["ledgerlive"]);
    const handler = getWebContentsCreatedHandler();

    const devtools = makeDevToolsContents();

    // Discovery with no owner visible, and the re-derivation at close time
    // still finds no owner.
    jest.mocked(webContents.getAllWebContents).mockReturnValue([]);
    discover(handler, devtools);

    closeTrackedWebviewDevTools(7);
    expect(devtools.close).toHaveBeenCalledTimes(1);

    cleanup(devtools);
  });
});

describe("recover webview policy", () => {
  const RECOVER_URL = "https://protect-frontend.recover.ledger.com/checkout";
  const APPLE_PAY_URL = "https://pay.apple.com/applepaycode?session=abc";
  const ELECTRON_USER_AGENT =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) ledger-live-desktop/2.140.0 Chrome/140.0.7339.249 Electron/45.8.2 Safari/537.36";

  type PopupWindow = {
    webContents: {
      id: number;
      loadURL: jest.Mock;
      setUserAgent: jest.Mock;
      setWindowOpenHandler: jest.Mock;
      listeners: Map<string, Array<(...args: unknown[]) => void>>;
    };
    close: jest.Mock;
    destroy: jest.Mock;
  };
  type OpenHandler = (details: { url: string; disposition: string; postBody?: unknown }) => {
    action: string;
    createWindow?: (options: Record<string, unknown>) => unknown;
    overrideBrowserWindowOptions?: Electron.BrowserWindowConstructorOptions;
  };

  const makePolicyGuest = (id: number, url: string) => ({
    id,
    hostWebContents: undefined,
    getType: jest.fn(() => "webview"),
    getURL: jest.fn(() => url),
    getUserAgent: jest.fn(() => ELECTRON_USER_AGENT),
    setUserAgent: jest.fn(),
    on: jest.fn(),
    once: jest.fn(),
    setWindowOpenHandler: jest.fn(),
    loadURL: jest.fn(() => Promise.resolve()),
  });

  const attach = (webpreferences: string, url = RECOVER_URL) => {
    const embedder = makeWindow();
    const created = (jest.mocked(app.on) as jest.Mock).mock.calls.find(
      ([eventName]) => eventName === "web-contents-created",
    )?.[1] as WebContentsCreatedHandler;
    created({} as Electron.Event, embedder as unknown as Electron.WebContents);
    const willAttach = embedder.on.mock.calls.find(
      ([eventName]) => eventName === "will-attach-webview",
    )?.[1] as (event: unknown, webPreferences: Record<string, string>, params: unknown) => void;
    const webPreferences = Object.fromEntries(webpreferences.split(",").map(e => e.split("=")));
    willAttach({ preventDefault: jest.fn() }, webPreferences, { src: url });

    const guest = makePolicyGuest(7, url);
    created({} as Electron.Event, guest as unknown as Electron.WebContents);
    const openHandler = guest.setWindowOpenHandler.mock.calls[0][0] as OpenHandler;
    return { guest, openHandler };
  };

  const openerless = { id: 400 };

  const recoverPreferences = [
    serializeAllowedOrigins(UNRESTRICTED_ORIGINS),
    serializeWebviewPolicy("recover"),
  ].join(",");

  const openPopup = (openHandler: OpenHandler) => {
    const response = openHandler({ url: APPLE_PAY_URL, disposition: "new-window" });
    response.createWindow?.({ ...response.overrideBrowserWindowOptions, webContents: openerless });
    return jest.mocked(BrowserWindow).mock.results.at(-1)?.value as PopupWindow;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    delete (globalThis as typeof globalThis & { __ledgerLiveWebviewHandlersSetup__?: boolean })
      .__ledgerLiveWebviewHandlersSetup__;
    setupWebviewHandlers(["ledgerlive"]);
  });

  it("keeps the default user agent and popup routing without a policy", () => {
    const { guest, openHandler } = attach(serializeAllowedOrigins(UNRESTRICTED_ORIGINS));

    expect(guest.setUserAgent).not.toHaveBeenCalled();
    expect(overrideUserAgent).not.toHaveBeenCalled();
    expect(openHandler({ url: APPLE_PAY_URL, disposition: "new-window" })).toEqual({
      action: "deny",
    });
    expect(openURL).toHaveBeenCalledWith(APPLE_PAY_URL);
  });

  it("gives the Recover guest and its frames a browser user agent", () => {
    const { guest } = attach(recoverPreferences);

    const browserUserAgent = expect.not.stringMatching(/Electron|ledger-live-desktop/);
    expect(guest.setUserAgent).toHaveBeenCalledWith(browserUserAgent);
    expect(overrideUserAgent).toHaveBeenCalledWith(guest, browserUserAgent);
  });

  it("opens Apple Pay from Recover as a hardened child window", () => {
    const { openHandler } = attach(recoverPreferences);

    const response = openHandler({ url: APPLE_PAY_URL, disposition: "new-window" });

    expect(response).toMatchObject({
      action: "allow",
      outlivesOpener: false,
      overrideBrowserWindowOptions: {
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
      },
    });
    expect(openURL).not.toHaveBeenCalled();
  });

  it("gives the popup and its frames the guest's user agent before its first load", () => {
    const { guest, openHandler } = attach(recoverPreferences);
    guest.getUserAgent.mockReturnValue("browser user agent");

    const popup = openPopup(openHandler);

    expect(popup.webContents.setUserAgent).toHaveBeenCalledWith("browser user agent");
    expect(overrideUserAgent).toHaveBeenCalledWith(popup.webContents, "browser user agent");
  });

  it("routes every other Recover popup as before", () => {
    const { openHandler } = attach(recoverPreferences);

    expect(openHandler({ url: "https://example.com/", disposition: "new-window" })).toEqual({
      action: "deny",
    });
    expect(openURL).toHaveBeenCalledWith("https://example.com/");
  });

  it("builds the popup from its own options only, on the opened WebContents", () => {
    const { openHandler } = attach(recoverPreferences);
    const response = openHandler({ url: APPLE_PAY_URL, disposition: "new-window" });

    response.createWindow?.({
      alwaysOnTop: true,
      frame: false,
      closable: false,
      x: 0,
      webContents: openerless,
    });

    const options = jest.mocked(BrowserWindow).mock.calls.at(-1)?.[0];
    expect(options).toMatchObject({ webContents: openerless, webPreferences: { sandbox: true } });
    expect(options).not.toHaveProperty("alwaysOnTop");
    expect(options).not.toHaveProperty("frame");
    expect(options).not.toHaveProperty("closable");
    expect(options).not.toHaveProperty("x");
  });

  it("drops the policy of a guest created outside the Recover origins", () => {
    const { guest, openHandler } = attach(recoverPreferences, "https://evil.com/");

    expect(guest.setUserAgent).not.toHaveBeenCalled();
    expect(overrideUserAgent).not.toHaveBeenCalled();
    expect(openHandler({ url: APPLE_PAY_URL, disposition: "new-window" })).toEqual({
      action: "deny",
    });
  });

  it("blocks guest navigations started by the popup", () => {
    const { guest, openHandler } = attach(recoverPreferences);
    const popup = openPopup(openHandler);
    const popupFrame = {};
    jest
      .mocked(webContents.fromFrame)
      .mockImplementation(
        frame =>
          (frame === popupFrame ? popup.webContents : undefined) as unknown as Electron.WebContents,
      );

    const navigate = (initiator: unknown) => {
      const preventDefault = jest.fn();
      for (const [name, listener] of guest.on.mock.calls) {
        if (name === "will-navigate" || name === "will-frame-navigate") {
          listener({ url: RECOVER_URL, isMainFrame: true, initiator, preventDefault });
        }
      }
      return preventDefault;
    };

    expect(navigate(popupFrame)).toHaveBeenCalled();
    expect(navigate({})).not.toHaveBeenCalled();
    expect(navigate(null)).not.toHaveBeenCalled();
  });

  it("disables device APIs in the popup documents", () => {
    const { openHandler } = attach(recoverPreferences);
    const popup = openPopup(openHandler);
    const onHeadersReceived = jest.mocked(session.defaultSession.webRequest.onHeadersReceived).mock
      .calls[0][0] as unknown as (details: unknown, callback: jest.Mock) => void;
    const callback = jest.fn();

    onHeadersReceived(
      {
        resourceType: "mainFrame",
        responseHeaders: { "permissions-policy": ["hid=*"] },
        webContents: { id: popup.webContents.id, getType: () => "window" },
      },
      callback,
    );

    const { responseHeaders } = callback.mock.calls[0][0];
    expect(responseHeaders["Permissions-Policy"]).toEqual([
      "hid=*",
      "hid=(), usb=(), serial=(), bluetooth=()",
    ]);
    expect(responseHeaders).not.toHaveProperty("permissions-policy");
  });

  it("denies Apple Pay when the Recover guest left its own origins", () => {
    const { guest, openHandler } = attach(recoverPreferences);
    guest.getURL.mockReturnValue("https://evil.com/");

    expect(openHandler({ url: APPLE_PAY_URL, disposition: "new-window" })).toEqual({
      action: "deny",
    });
  });

  it("locks the popup to the Apple Pay origin", () => {
    const { openHandler } = attach(recoverPreferences);
    const popup = openPopup(openHandler);
    const [, listener] = getBeforeRequest();
    const popupContents = { id: popup.webContents.id, getType: () => "window" };
    const callback = jest.fn();

    listener(
      { url: APPLE_PAY_URL, resourceType: "mainFrame", webContents: popupContents },
      callback,
    );
    listener(
      { url: "https://evil.com/", resourceType: "mainFrame", webContents: popupContents },
      callback,
    );
    listener(
      { url: "file:///etc/hosts", resourceType: "subFrame", webContents: popupContents },
      callback,
    );

    expect(callback.mock.calls).toEqual([[{}], [{ cancel: true }], [{ cancel: true }]]);

    const preventDefault = jest.fn();
    for (const guard of popup.webContents.listeners.get("will-navigate") ?? []) {
      guard({ url: "https://evil.com/", isMainFrame: true, preventDefault });
    }
    expect(preventDefault).toHaveBeenCalled();

    const popupOpenHandler = popup.webContents.setWindowOpenHandler.mock.calls[0][0];
    expect(popupOpenHandler({ url: APPLE_PAY_URL })).toEqual({ action: "deny" });
  });

  it("denies every permission request from the popup only", () => {
    const { openHandler } = attach(recoverPreferences);
    const popup = openPopup(openHandler);
    const permissionHandler = jest.mocked(session.defaultSession.setPermissionRequestHandler).mock
      .calls[0][0] as unknown as (contents: unknown, permission: string, cb: jest.Mock) => void;
    const callback = jest.fn();

    permissionHandler(popup.webContents, "hid", callback);
    permissionHandler({ id: 1 }, "hid", callback);

    expect(callback.mock.calls).toEqual([[false], [true]]);
  });

  it("closes the popup when a new one opens and when the guest goes away", () => {
    const { guest, openHandler } = attach(recoverPreferences);
    const first = openPopup(openHandler);
    const second = openPopup(openHandler);

    expect(first.destroy).toHaveBeenCalled();

    const destroyed = guest.once.mock.calls.find(([name]) => name === "destroyed")?.[1];
    destroyed();

    expect(second.destroy).toHaveBeenCalled();
  });

  it("closes the popup when the guest main frame leaves the Recover origins", () => {
    const { guest, openHandler } = attach(recoverPreferences);
    const popup = openPopup(openHandler);

    for (const [name, listener] of guest.on.mock.calls) {
      if (name === "did-frame-navigate") listener({}, "https://evil.com/", 200, "OK", true);
    }

    expect(popup.destroy).toHaveBeenCalled();
    expect(popup.close).not.toHaveBeenCalled();
  });
});
