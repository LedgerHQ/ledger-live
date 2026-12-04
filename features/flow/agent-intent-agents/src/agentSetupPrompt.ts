// Copied from @ledgerhq/agent-intent-sdk `buildAgentSetupPrompt`: import it once the SDK runs in React Native (NTTVS-1198).
export function buildAgentSetupPrompt(appUrl: string): string {
  return `Use the latest Ledger wallet-cli (npm package @ledgerhq/wallet-cli) and its agent skill with \`wallet-cli skill install --force\`, then follow the skill's Agent Intent section to enroll an agent with the app at ${promptAppUrl(appUrl)}.`;
}

function promptAppUrl(appUrl: string): string {
  const url = new URL(appUrl);
  if (url.protocol === "https:") return url.host;
  if (url.protocol === "http:") return url.origin;
  throw new Error(`The Agent Intent app URL must be http(s), got "${appUrl}".`);
}
