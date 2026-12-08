export function toHttpsImageUrl(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  try {
    const url = new URL(value);
    const hasCredentials = url.username !== "" || url.password !== "";
    return url.protocol === "https:" && !hasCredentials ? url.href : undefined;
  } catch {
    return undefined;
  }
}
