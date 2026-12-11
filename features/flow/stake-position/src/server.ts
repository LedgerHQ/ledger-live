import { z } from "zod";
import type { StakePositionOpenParams, StakePositionOpenResult } from "./types";

const walletApiValue = z.string().trim().min(1).max(128);

const openParamsSchema = z.object({
  accountId: walletApiValue,
  positionId: walletApiValue,
  // An intent this host does not know opens the details, as a host without intents would.
  intent: z.literal("withdraw").optional().catch(undefined),
});

/** What the position opens for: it ends with the bridge session of the request that asked for it. */
export type StakePositionOpenContext = Readonly<{ signal?: AbortSignal }>;

export type StakePositionUiHooks = Readonly<{
  "position.open": (
    params: StakePositionOpenParams,
    context: StakePositionOpenContext,
  ) => Promise<StakePositionOpenResult>;
}>;

type OpenRequest = Readonly<{ params?: unknown }>;

// The server hands a custom handler its context after the request; `signal` is the one of the
// bridge session, absent for a server that has none.
export const handlers = ({ uiHooks }: { uiHooks: StakePositionUiHooks }) => ({
  "custom.stake.position.open": async (
    request: OpenRequest,
    context?: object,
  ): Promise<StakePositionOpenResult> =>
    uiHooks["position.open"](openParamsSchema.parse(request.params), {
      signal: (context as StakePositionOpenContext | undefined)?.signal,
    }),
});
