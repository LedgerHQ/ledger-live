import type { FetchBaseQueryError, NamedSchemaError } from "@reduxjs/toolkit/query";

export const AVATAR_CATALOGUE_KEEP_UNUSED_DATA_FOR = 60 * 60;

export function describeSchemaFailure(error: NamedSchemaError): FetchBaseQueryError {
  const issues = error.issues
    .map(issue => {
      const path = issue.path?.map(String).join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join("; ");

  return {
    status: "CUSTOM_ERROR",
    error: `${error.schemaName} rejected the response — ${issues}`,
  };
}
