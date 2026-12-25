export const MAX_LOG_CHARS = 50_000;
export const MAX_MESSAGE_LOGS = 1_000;
export const MAX_MESSAGE_CHARS = 1_000_000;
/** As many as the memory of the desktop logger. */
export const MAX_BACKLOG_LOGS = 3_000;
export const MAX_BACKLOG_CHARS = 5_000_000;
/** The backlog and its notice: a smaller backlog would drop logs on resume. */
export const MAX_KEPT_LOGS = MAX_BACKLOG_LOGS + 1;
export const MAX_KEPT_CHARS = MAX_BACKLOG_CHARS + MAX_LOG_CHARS;

export const BATCH_INTERVAL_MS = 250;
export const RENEW_INTERVAL_MS = 30_000;
/** Longer than the minute between two timers of a background browser tab. */
export const SUBSCRIPTION_TTL_MS = 100_000;
