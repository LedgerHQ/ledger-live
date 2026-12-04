export type ChecksEvent = Readonly<{
  type: "RETRY" | "SKIP" | "CONTINUE" | "CLOSE" | "USER_ACCEPT" | "USER_DECLINE";
}>;

export type ChecksHandlers = Readonly<{
  onStart: () => void;
  onRetry: () => void;
  onCloseSheet: () => void;
  onAcceptUpdate: () => void;
  onDeclineUpdate: () => void;
}>;

type Input = Readonly<{
  machineState: string | null;
  send: (event: ChecksEvent) => unknown;
  /** Seeded funnel only: a click to send before the event. */
  beforeStart?: () => void;
  beforeDeclineUpdate?: () => void;
}>;

/** The buttons of the checks, the same for the seeded and the unseeded funnel. */
export function toChecksHandlers({
  machineState,
  send,
  beforeStart,
  beforeDeclineUpdate,
}: Input): ChecksHandlers {
  return {
    onStart: () => {
      beforeStart?.();
      send({ type: machineState === "checks.checksIdle" ? "RETRY" : "CONTINUE" });
    },
    onRetry: () => send({ type: "RETRY" }),
    onCloseSheet: () => send({ type: "CLOSE" }),
    onAcceptUpdate: () => send({ type: "USER_ACCEPT" }),
    onDeclineUpdate: () => {
      beforeDeclineUpdate?.();
      send({ type: "USER_DECLINE" });
    },
  };
}
