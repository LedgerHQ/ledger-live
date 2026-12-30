const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Tells a local page or client from a foreign web page. Only browsers send a trustworthy `Origin`,
 * so this stops web pages, not other programs.
 */
export function isAllowedOrigin(
  origin: string | undefined,
  allowedOrigins: readonly string[] = [],
): boolean {
  if (origin === undefined || allowedOrigins.includes(origin)) return true;
  return URL.canParse(origin) && LOCAL_HOSTNAMES.has(new URL(origin).hostname);
}
