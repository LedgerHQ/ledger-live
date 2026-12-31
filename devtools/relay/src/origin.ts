const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const WEB_TOOLS_ORIGINS = new Set([
  "https://web-tools.ledgerlabs.net",
  "https://live.ledger.tools",
]);
const WEB_TOOLS_PREVIEW_ORIGIN = /^https:\/\/web-tools-pr-\d+\.aws\.sbx\.ldg-tech\.com$/;

export function isAllowedOrigin(
  origin: string | undefined,
  allowedOrigins: readonly string[] = [],
): boolean {
  if (origin === undefined) return true;

  const isWebTools = WEB_TOOLS_ORIGINS.has(origin) || WEB_TOOLS_PREVIEW_ORIGIN.test(origin);
  const isLocal = URL.canParse(origin) && LOCAL_HOSTNAMES.has(new URL(origin).hostname);
  return isWebTools || isLocal || allowedOrigins.includes(origin);
}

/** Reads the `--allow-origin <url>` option. Returns `undefined` when its value is not an http(s) URL. */
export function parseAllowedOrigins(argv: readonly string[]): string[] | undefined {
  const optionIndex = argv.indexOf("--allow-origin");
  if (optionIndex === -1) return [];

  const url = argv[optionIndex + 1] ?? "";
  if (!/^https?:\/\//.test(url) || !URL.canParse(url)) return undefined;
  return [new URL(url).origin];
}
