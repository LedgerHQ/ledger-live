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
  redactPortfolioApiAction,
  redactPortfolioApiState,
} from "@shared/api-services";

export function sanitizeDevToolsAction<A extends Action>(action: A): A {
  return redactAgentIntentIdentityAction(
    redactEarnApiAction(redactPortfolioApiAction(redactCardApiAction(action))),
  );
}

export function sanitizeDevToolsState<S>(state: S): S {
  return redactAgentIntentIdentityState(
    redactEarnApiState(redactPortfolioApiState(redactCardApiState(state))),
  );
}
