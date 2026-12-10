// Mobile variant of @ledgerhq/agent-intent-sdk `buildAgentSetupPrompt`: use the SDK one once it has it (NTTVS-1426) and runs in React Native (NTTVS-1198).
const MOBILE_ENROLLMENT_LINK_BASE = "ledgerwallet://agent-intent";

export function buildAgentSetupPrompt(appUrl: string): string {
  const appOrigin = new URL(appUrl).origin;
  return `Use the latest Ledger wallet-cli (npm package @ledgerhq/wallet-cli) and its agent skill with \`wallet-cli skill install --force\`, then follow the skill's Agent Intent section to enroll an agent with the app at ${promptAppUrl(appUrl)}. I'm on Ledger Wallet mobile: when you send me the enrollment link, replace \`${appOrigin}\` at its start with \`${MOBILE_ENROLLMENT_LINK_BASE}\` and keep the rest (\`/agents/new?...\`) exactly as printed, so it opens in Ledger Wallet.`;
}

function promptAppUrl(appUrl: string): string {
  const url = new URL(appUrl);
  if (url.protocol === "https:") return url.host;
  if (url.protocol === "http:") return url.origin;
  throw new Error(`The Agent Intent app URL must be http(s), got "${appUrl}".`);
}
