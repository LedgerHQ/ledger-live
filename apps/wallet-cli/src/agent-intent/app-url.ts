import { AGENT_INTENT_LEDGER_WALLET_URL } from "@ledgerhq/agent-intent-sdk";
import type { AgentIntentProfileMeta } from "../session/session-store";
import { assertServiceUrl } from "./relay";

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
