import type { AgentIntentProfileMeta } from "../session/session-store";
import { assertServiceUrl } from "./relay";

// Copied from agent-intent-sdk#80 until its release: then import AGENT_INTENT_LEDGER_WALLET_URL and
// pass `appUrl` to createAgentIntentClient instead of moveLinkToApp.
export const AGENT_INTENT_LEDGER_WALLET_URL = "ledgerwallet://agent-intent/";

export function isLedgerWalletAppUrl(value: string): boolean {
  try {
    const { href } = new URL(value);
    return href === AGENT_INTENT_LEDGER_WALLET_URL || `${href}/` === AGENT_INTENT_LEDGER_WALLET_URL;
  } catch {
    return false;
  }
}

export function assertAppUrl(value: string, flagName: string): void {
  if (isLedgerWalletAppUrl(value)) return;
  if (!/^https?:$/.test(new URL(value).protocol)) {
    throw new Error(`--${flagName} must be an http(s) URL or ${AGENT_INTENT_LEDGER_WALLET_URL}.`);
  }
  assertServiceUrl(value, flagName);
}

/** A profile keeps an app URL only for Ledger Wallet: its review and recovery links open there. */
export function storedAppUrl(profile: AgentIntentProfileMeta): string | undefined {
  if (profile.appUrl === undefined) return undefined;
  if (isLedgerWalletAppUrl(profile.appUrl)) return AGENT_INTENT_LEDGER_WALLET_URL;
  throw new Error(
    `Agent Intent profile "${profile.profileId}" has an invalid stored app URL — only ` +
      `${AGENT_INTENT_LEDGER_WALLET_URL} can be stored: fix or remove it in session.yaml.`,
  );
}

/**
 * The review link on `appUrl`, or null when the link doesn't parse. SDK 0.4.0 resolves the BFF's
 * path against its frontend, so a "//" path can carry the link to another host: copy, don't resolve.
 */
export function moveLinkToApp(deeplink: string, appUrl: string): string | null {
  try {
    const { pathname, search, hash } = new URL(deeplink);
    const link = new URL(appUrl);
    link.pathname = pathname;
    link.search = search;
    link.hash = hash;
    return link.toString();
  } catch {
    return null;
  }
}
