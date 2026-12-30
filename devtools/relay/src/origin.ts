const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);
const WEB_TOOLS_ORIGIN = "https://web-tools.ledgerlabs.net";

/**
 * Tells web-tools and local clients from a foreign web page. Only browsers send a trustworthy `Origin`,
 * so this stops web pages, not other programs.
 */
export function isAllowedOrigin(
  origin: string | undefined,
  allowedOrigins: readonly string[] = [],
): boolean {
  if (origin === undefined || origin === WEB_TOOLS_ORIGIN) return true;
  if (allowedOrigins.includes(origin)) return true;
  return URL.canParse(origin) && LOCAL_HOSTNAMES.has(new URL(origin).hostname);
}
