export const GEO_RESTRICTED_REASON = "geoRestricted";

type Readiness = Readonly<{ ready: boolean; reason?: string }>;

export function isGeoRestricted(readiness?: Readiness): boolean {
  return readiness?.ready === false && readiness.reason === GEO_RESTRICTED_REASON;
}

export function anyGeoRestricted(readinesses: Iterable<Readiness | undefined>): boolean {
  for (const readiness of readinesses) {
    if (isGeoRestricted(readiness)) return true;
  }
  return false;
}
