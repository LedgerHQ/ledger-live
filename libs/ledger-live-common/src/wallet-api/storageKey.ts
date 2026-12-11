const escapeSegment = (segment: string): string =>
  segment
    .replaceAll("%", "%25")
    .replaceAll(":", "%3A")
    .replaceAll(".", "%2E")
    .replaceAll("-", "%2D");

/** Has no dot, so electron-store keeps it flat, and no dash, so no legacy key equals it. */
export const liveAppStorageKey = (storeId: string, key: string): string =>
  `liveapp:${escapeSegment(storeId)}:${escapeSegment(key)}`;
