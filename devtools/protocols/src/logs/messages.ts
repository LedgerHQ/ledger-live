import { z } from "zod";

const Subscription = z.object({ subscriptionId: z.string() });

export const LogsSchemas = {
  /** Tool to host: start streaming, or renew a subscription before it expires. */
  "LogsMessages:subscribe": Subscription,
  /** Tool to host: stop streaming. */
  "LogsMessages:unsubscribe": Subscription,
  /** Host to tool: the latest logs, newest first, sent once per new subscription. */
  "LogsMessages:backlog": Subscription.extend({ logs: z.array(z.string()) }),
  /** Host to tool: the logs since the previous message, newest first. */
  "LogsMessages:batch": z.object({ logs: z.array(z.string()) }),
} as const;

export type LogsMessages = {
  [K in keyof typeof LogsSchemas]: z.infer<(typeof LogsSchemas)[K]>;
};

export const LOGS_PAYLOAD_KINDS = [
  "LogsMessages:backlog",
  "LogsMessages:batch",
] as const satisfies readonly (keyof LogsMessages)[];
