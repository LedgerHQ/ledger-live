// The renderer only names a policy: main defines what it allows.
export const WEBVIEW_POLICY_PREFERENCE = "ledgerLiveWebviewPolicy";

const WEBVIEW_POLICIES = ["recover"] as const;

export type WebviewPolicy = (typeof WEBVIEW_POLICIES)[number];

const webviewPolicies: ReadonlySet<string> = new Set(WEBVIEW_POLICIES);

export function serializeWebviewPolicy(policy: WebviewPolicy): string {
  return `${WEBVIEW_POLICY_PREFERENCE}=${policy}`;
}

export function parseWebviewPolicy(value: unknown): WebviewPolicy | undefined {
  return typeof value === "string" && webviewPolicies.has(value)
    ? (value as WebviewPolicy)
    : undefined;
}
