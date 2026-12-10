import { analyticsConsentInfoSchema } from "@domain/entity-analytics-consent";
import { z } from "zod";

export const settingsPrivacySchema = z.object({
  /** App performance. */
  analytics: z.boolean(),
  /** Personalized experience. */
  personalizedRecommendations: z.boolean(),
  /** Bug reports. */
  bugReports: z.boolean(),
  consent: analyticsConsentInfoSchema,
});
