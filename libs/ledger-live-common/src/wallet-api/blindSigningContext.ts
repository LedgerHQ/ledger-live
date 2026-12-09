import { liveBlindSigningReporter } from "@ledgerhq/live-dmk-shared";
import { AppManifest } from "./types";

/**
 * Scope the blind-signing reporter's `liveAppContext` to a single signing
 * call so events from other concurrent flows (e.g. a native send opened over
 * a live-app webview) are not attributed to the live app.
 *
 * Use this around any `uiHook["transaction.sign" | "message.sign" | ...]` or
 * `bridge.signOperation` invocation triggered on behalf of a live app.
 *
 * Two consumers read this now: the blind-signing reporter, and the earn funnel's sign stage
 * (`bridge/impl.ts`), which uses it to attribute a signature to its live app. Changing the
 * scope or lifetime here changes both. LIVE-36571 removes the funnel's dependency on it.
 *
 * Scopes overlap: a queued request keeps its scope open while the one before it signs, and
 * they need not end in the reverse order they started. So the context is the newest scope still
 * open, not a value saved at entry, which a scope ending last would put back after the others.
 * Once none is open, the value from before the first one comes back.
 */
const openScopes: { id: string }[] = [];
let contextOutsideScopes: string | null = null;

export async function withLiveAppContext<T>(
  manifest: Pick<AppManifest, "id">,
  fn: () => Promise<T>,
): Promise<T> {
  if (openScopes.length === 0) {
    contextOutsideScopes = liveBlindSigningReporter.getContext().liveAppContext ?? null;
  }
  const scope = { id: manifest.id };
  openScopes.push(scope);
  liveBlindSigningReporter.setContext({ liveAppContext: scope.id });
  try {
    return await fn();
  } finally {
    openScopes.splice(openScopes.indexOf(scope), 1);
    liveBlindSigningReporter.setContext({
      liveAppContext: openScopes.at(-1)?.id ?? contextOutsideScopes,
    });
  }
}
