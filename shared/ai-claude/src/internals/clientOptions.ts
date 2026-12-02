import type { ClientOptions } from "@anthropic-ai/sdk";

export const ANTHROPIC_API_URL = "https://api.anthropic.com";
const TEN_MINUTES_IN_MS = 600_000;

export function clientOptions(apiKey: string): ClientOptions {
  return {
    apiKey,
    baseURL: ANTHROPIC_API_URL,
    dangerouslyAllowBrowser: true,
    maxRetries: 2,
    timeout: TEN_MINUTES_IN_MS,
    logLevel: "off",
    openTelemetry: false,
  };
}
