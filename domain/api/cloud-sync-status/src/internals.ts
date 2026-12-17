import type { FetchBaseQueryError, NamedSchemaError } from "@reduxjs/toolkit/query";
import { z } from "zod";

// Private to the package: no barrel re-exports this file.

/** The body of `GET <cloudSyncApiBaseUrl>/_info`. */
export const CloudSyncServiceStatusSchema = z.object({
  name: z.string(),
  version: z.string(),
});

export type CloudSyncServiceStatus = z.infer<typeof CloudSyncServiceStatusSchema>;

export const CLOUD_SYNC_STATUS_TAGS = ["CloudSyncServiceStatus"] as const;

/**
 * The typed error of a body that is not a Cloud Sync status, naming every failing path, for
 * `catchSchemaFailure`: the package has no logger to reach from `onSchemaFailure`.
 */
export function describeCloudSyncStatusFailure(error: NamedSchemaError): FetchBaseQueryError {
  const issues = error.issues
    .map(issue => {
      const path = issue.path?.map(String).join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join("; ");
  return {
    status: "CUSTOM_ERROR",
    error: `The Cloud Sync status response was rejected: ${issues}`,
  };
}
