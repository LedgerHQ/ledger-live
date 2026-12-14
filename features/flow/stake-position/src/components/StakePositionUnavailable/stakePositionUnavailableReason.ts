export const UNAVAILABLE_REASON = {
  loading: "loading",
  notFound: "notFound",
  error: "error",
} as const;

export type UnavailableReason = (typeof UNAVAILABLE_REASON)[keyof typeof UNAVAILABLE_REASON];
