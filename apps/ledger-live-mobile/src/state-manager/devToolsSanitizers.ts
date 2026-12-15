import type { Action } from "@reduxjs/toolkit";
import {
  redactAgentIntentIdentityAction,
  redactAgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import {
  redactCardApiAction,
  redactCardApiState,
  redactEarnApiAction,
  redactEarnApiState,
} from "@shared/api-services";

/** What the Redux dev tools may see: the Card, Earn and Agent Intent identity slices and their actions are redacted. */
export const devToolsSanitizers = {
  actionSanitizer: <A extends Action>(action: A): A =>
    redactAgentIntentIdentityAction(redactEarnApiAction(redactCardApiAction(action))),
  stateSanitizer: <S>(state: S): S =>
    redactAgentIntentIdentityState(redactEarnApiState(redactCardApiState(state))),
};
