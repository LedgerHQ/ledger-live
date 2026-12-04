import Config from "react-native-config";

/** The Earn backend of the build's `.env` file. Empty, or missing, turns it off. */
export function getEarnApiBaseUrl(
  configuredUrl: string | undefined = Config.EARN_API_BASE_URL,
): string {
  return (configuredUrl ?? "").trim();
}
