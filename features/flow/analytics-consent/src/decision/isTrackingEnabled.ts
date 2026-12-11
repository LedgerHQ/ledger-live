import type { AnalyticsConsentInfo } from "@domain/entity-analytics-consent";
import { resolveAnalyticsOptInParams } from "../utils/resolveAnalyticsOptInParams";
import { getAnalyticsConsentDecision } from "./getAnalyticsConsentDecision";

export type IsTrackingEnabledInput = Readonly<{
  /** App performance. */
  analytics: boolean;
  /** Personalized experience. */
  personalizedRecommendations: boolean;
  consent: AnalyticsConsentInfo;
  /** The resolved `analyticsOptIn` feature flag. */
  analyticsOptIn: { enabled?: boolean; params?: unknown } | null | undefined;
}>;

/**
 * Whether the app may track the user: one of the two analytics toggles is on, unless the
 * `analyticsOptIn` flag is on and the consent has to be renewed.
 */
export function isTrackingEnabled({
  analytics,
  personalizedRecommendations,
  consent,
  analyticsOptIn,
}: IsTrackingEnabledInput): boolean {
  if (analyticsOptIn?.enabled) {
    const decision = getAnalyticsConsentDecision(
      consent,
      resolveAnalyticsOptInParams(analyticsOptIn),
    );
    if (decision.kind === "renewal") return false;
  }
  return analytics || personalizedRecommendations;
}
