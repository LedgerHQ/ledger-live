import {
  getPolicyPopupWindowOptions,
  getWebviewPolicyRules,
  isPolicyPopupAllowed,
  isPolicyPopupOrigin,
  scopeWebviewPolicy,
  takeWebviewPolicy,
  toBrowserUserAgent,
} from "./webviewPolicy.helpers";
import { WEBVIEW_POLICY_PREFERENCE } from "~/bridge/webviewPolicy";

const RECOVER_PROD = "https://protect-frontend.recover.ledger.com/checkout";
const APPLE_PAY_CODE = "https://pay.apple.com/applepaycode?session=abc";

describe("takeWebviewPolicy", () => {
  it.each([
    ["recover", "recover"],
    ["unknown", undefined],
    [undefined, undefined],
    [42, undefined],
  ])("reads %p as %p and removes the key", (value, expected) => {
    const webPreferences = { [WEBVIEW_POLICY_PREFERENCE]: value } as Electron.WebPreferences;

    expect(takeWebviewPolicy(webPreferences)).toBe(expected);
    expect(webPreferences).not.toHaveProperty(WEBVIEW_POLICY_PREFERENCE);
  });
});

describe("toBrowserUserAgent", () => {
  it("drops the app and Electron tokens from Electron's default user agent", () => {
    expect(
      toBrowserUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) ledger-live-desktop/2.140.0 Chrome/140.0.7339.249 Electron/45.8.2 Safari/537.36",
      ),
    ).toBe(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.7339.249 Safari/537.36",
    );
  });

  it("leaves a browser user agent unchanged", () => {
    const chrome =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

    expect(toBrowserUserAgent(chrome)).toBe(chrome);
  });
});

describe("isPolicyPopupAllowed", () => {
  const recover = getWebviewPolicyRules("recover");
  const request = {
    url: APPLE_PAY_CODE,
    disposition: "new-window",
    hasPostBody: false,
    openerMainFrameUrl: RECOVER_PROD,
  };

  it("allows the Apple Pay code page opened from Recover", () => {
    expect(isPolicyPopupAllowed(recover, request)).toBe(true);
    expect(isPolicyPopupAllowed(recover, { ...request, disposition: "foreground-tab" })).toBe(true);
  });

  it("never allows a popup without a policy", () => {
    expect(isPolicyPopupAllowed(getWebviewPolicyRules(undefined), request)).toBe(false);
  });

  it.each([
    "http://pay.apple.com/applepaycode",
    "https://pay.apple.com.evil.com/applepaycode",
    "https://evil.com/?next=https://pay.apple.com",
    "https://user@pay.apple.com/applepaycode",
    "https://pay.apple.com:8443/applepaycode",
    "https://apple.com/",
    "https://www.apple.com/apple-pay/",
    "javascript:alert(1)",
    "not a url",
  ])("denies %s", url => {
    expect(isPolicyPopupAllowed(recover, { ...request, url })).toBe(false);
  });

  it.each([
    "https://evil.com/",
    "https://protect-frontend.recover.ledger.com.evil.com/",
    "http://protect-frontend.recover.ledger.com/",
    "https://localhost/",
    "about:blank",
  ])("denies a popup opened from %s", openerMainFrameUrl => {
    expect(isPolicyPopupAllowed(recover, { ...request, openerMainFrameUrl })).toBe(false);
  });

  it("denies a background tab, a default disposition and a POST", () => {
    expect(isPolicyPopupAllowed(recover, { ...request, disposition: "background-tab" })).toBe(
      false,
    );
    expect(isPolicyPopupAllowed(recover, { ...request, disposition: "default" })).toBe(false);
    expect(isPolicyPopupAllowed(recover, { ...request, hasPostBody: true })).toBe(false);
  });
});

describe("getPolicyPopupWindowOptions", () => {
  it("pins the popup isolation", () => {
    expect(getPolicyPopupWindowOptions({ devTools: false }).webPreferences).toMatchObject({
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      nodeIntegrationInWorker: false,
      webSecurity: true,
      webviewTag: false,
      devTools: false,
    });
  });
});

describe("scopeWebviewPolicy", () => {
  it("keeps the policy only for a guest created on its origins", () => {
    expect(scopeWebviewPolicy("recover", RECOVER_PROD)).toBe("recover");
    expect(scopeWebviewPolicy("recover", "https://evil.com/")).toBeUndefined();
    expect(scopeWebviewPolicy("recover", "https://localhost/")).toBeUndefined();
    expect(scopeWebviewPolicy(undefined, RECOVER_PROD)).toBeUndefined();
  });
});

describe("isPolicyPopupOrigin", () => {
  it.each([
    ["https://pay.apple.com", true],
    ["https://pay.apple.com/", true],
    ["https://apple.com", false],
    ["file://", false],
    ["https://protect-frontend.recover.ledger.com", false],
  ])("%s → %p", (origin, expected) => {
    expect(isPolicyPopupOrigin(origin)).toBe(expected);
  });
});
