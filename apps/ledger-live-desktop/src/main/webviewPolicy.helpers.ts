import {
  WEBVIEW_POLICY_PREFERENCE,
  parseWebviewPolicy,
  type WebviewPolicy,
} from "~/bridge/webviewPolicy";

type WebviewPolicyRules = {
  browserUserAgent: boolean;
  /** Opened as a child window, so `window.opener` is kept */
  popupOrigin?: string;
  /** Pinned, since the Recover manifests declare `domains: ["https://"]` */
  guestOrigins?: readonly string[];
};

const WEBVIEW_POLICY_RULES: Record<WebviewPolicy, WebviewPolicyRules> = {
  // Stripe's Apple Pay QR code flow (Chargebee checkout)
  recover: {
    browserUserAgent: true,
    popupOrigin: "https://pay.apple.com",
    guestOrigins: [
      "https://protect-frontend.recover.ledger.com",
      "https://protect-frontend.ppr.recover.ledger.com",
      "https://protect-frontend-lumen.ppr.recover.ledger.com",
      "https://protect-frontend.stg.recover.ledger-test.com",
      "https://protect-frontend-lumen.stg.recover.ledger-test.com",
    ],
  },
};

const POLICY_POPUP_ORIGINS: readonly string[] = Object.values(WEBVIEW_POLICY_RULES).flatMap(rules =>
  rules.popupOrigin ? [rules.popupOrigin] : [],
);

const POLICY_POPUP_PERMISSIONS_POLICY = "hid=(), usb=(), serial=(), bluetooth=()";

export function getWebviewPolicyRules(policy: WebviewPolicy | undefined): WebviewPolicyRules {
  return policy ? WEBVIEW_POLICY_RULES[policy] : { browserUserAgent: false };
}

/** Drops a policy requested for a guest whose first URL is outside the policy's origins. */
export function scopeWebviewPolicy(
  policy: WebviewPolicy | undefined,
  src: string,
): WebviewPolicy | undefined {
  return policy && isPolicyGuestOrigin(WEBVIEW_POLICY_RULES[policy], src) ? policy : undefined;
}

export function isPolicyPopupOrigin(origin: string): boolean {
  return POLICY_POPUP_ORIGINS.some(popupOrigin => isSameOrigin(origin, popupOrigin));
}

/** Header values are appended last, so they win over the page's own policy for the same feature. */
export function withPolicyPopupHeaders(
  responseHeaders: Record<string, string[]> | undefined,
): Record<string, string[]> {
  const headers: Record<string, string[]> = { ...responseHeaders };
  const existingKey = Object.keys(headers).find(key => key.toLowerCase() === "permissions-policy");
  const existing = existingKey ? (headers[existingKey] ?? []) : [];
  if (existingKey) delete headers[existingKey];
  headers["Permissions-Policy"] = [...existing, POLICY_POPUP_PERMISSIONS_POLICY];
  return headers;
}

export function takeWebviewPolicy(
  webPreferences: Electron.WebPreferences,
): WebviewPolicy | undefined {
  const preferences = webPreferences as Record<string, unknown>;
  const policy = parseWebviewPolicy(preferences[WEBVIEW_POLICY_PREFERENCE]);
  delete preferences[WEBVIEW_POLICY_PREFERENCE];
  return policy;
}

/** Payment providers disable wallets on Electron's `<app>/<version>` and `Electron/<version>` tokens. */
export function toBrowserUserAgent(userAgent: string): string {
  return userAgent
    .replace(/ Electron\/\S+/, "")
    .replace(/(\(KHTML, like Gecko\)) .*?(Chrome\/)/, "$1 $2");
}

export function isSameOrigin(url: string, origin: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.origin === origin && parsed.username === "" && parsed.password === "";
  } catch {
    return false;
  }
}

type PopupRequest = {
  url: string;
  disposition: string;
  hasPostBody: boolean;
  openerMainFrameUrl: string;
};

export function isPolicyGuestOrigin(rules: WebviewPolicyRules, mainFrameUrl: string): boolean {
  return !!rules.guestOrigins?.some(origin => isSameOrigin(mainFrameUrl, origin));
}

const POPUP_DISPOSITIONS: ReadonlySet<string> = new Set(["new-window", "foreground-tab"]);

export function isPolicyPopupAllowed(
  rules: WebviewPolicyRules,
  { url, disposition, hasPostBody, openerMainFrameUrl }: PopupRequest,
): boolean {
  if (!rules.popupOrigin || hasPostBody || !POPUP_DISPOSITIONS.has(disposition)) return false;
  if (!isSameOrigin(url, rules.popupOrigin)) return false;
  return isPolicyGuestOrigin(rules, openerMainFrameUrl);
}

const POPUP_WIDTH = 480;
const POPUP_HEIGHT = 720;

/** Pins every security preference the child would otherwise inherit from its opener. */
export function getPolicyPopupWindowOptions({
  devTools,
}: {
  devTools: boolean;
}): Electron.BrowserWindowConstructorOptions {
  return {
    width: POPUP_WIDTH,
    height: POPUP_HEIGHT,
    minWidth: POPUP_WIDTH,
    minHeight: POPUP_HEIGHT,
    autoHideMenuBar: true,
    fullscreenable: false,
    show: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      nodeIntegrationInWorker: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      safeDialogs: true,
      navigateOnDragDrop: false,
      spellcheck: false,
      devTools,
    },
  };
}
