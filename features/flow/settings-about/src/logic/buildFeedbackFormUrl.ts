export type FeedbackFormContext = Readonly<{
  appVersion: string;
  language: string;
  platformOs: string;
  platformVersion: string;
  modelId?: string;
  firmwareVersion?: string;
  equipmentId?: string | null;
}>;

/** The feedback form URL with the context that lets support link a response to a user's setup. */
export function buildFeedbackFormUrl(
  baseUrl: string | null | undefined,
  context: FeedbackFormContext,
  extraParams: Readonly<Record<string, string>> = {},
): string | null {
  if (!baseUrl) return null;

  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return null;
  }

  url.hash = `app_version=${context.appVersion}`;

  url.searchParams.set("app_language", context.language);
  url.searchParams.set("platform_os", context.platformOs);
  url.searchParams.set("platform_version", context.platformVersion);
  url.searchParams.set("model_id", context.modelId ?? "");
  url.searchParams.set("firmware_version", context.firmwareVersion ?? "");

  if (context.equipmentId) url.searchParams.set("equipment_id", context.equipmentId);

  for (const [key, value] of Object.entries(extraParams)) url.searchParams.set(key, value);

  return url.toString();
}
