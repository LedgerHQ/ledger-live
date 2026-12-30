const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const WEB_TOOLS_ORIGIN = "https://web-tools.ledgerlabs.net";
const WEB_TOOLS_PREVIEW_ORIGIN = /^https:\/\/web-tools-pr-\d+\.aws\.sbx\.ldg-tech\.com$/;

/**
 * Tells web-tools and local clients from a foreign web page. Only browsers send a trustworthy `Origin`,
 * so this stops web pages, not other programs.
 */
export function isAllowedOrigin(
  origin: string | undefined,
  allowedOrigins: readonly string[] = [],
): boolean {
  if (origin === undefined || origin === WEB_TOOLS_ORIGIN) return true;
  if (WEB_TOOLS_PREVIEW_ORIGIN.test(origin) || allowedOrigins.includes(origin)) return true;
  return URL.canParse(origin) && LOCAL_HOSTNAMES.has(new URL(origin).hostname);
}

/** Reads the `--allow-origin <url>` option. Returns `undefined` when its value is not an http(s) URL. */
export function parseAllowedOrigins(argv: readonly string[]): string[] | undefined {
  const optionIndex = argv.indexOf("--allow-origin");
  if (optionIndex === -1) return [];

  const url = argv[optionIndex + 1] ?? "";
  if (!/^https?:\/\//.test(url) || !URL.canParse(url)) return undefined;
  return [new URL(url).origin];
}
