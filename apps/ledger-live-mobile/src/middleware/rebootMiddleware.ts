import { Middleware } from "@reduxjs/toolkit";
import { AppStateActionTypes } from "../actions/types";
import { wipeCountervalues } from "@domain/entity-market-countervalues";
import { State } from "~/reducers/types";

const isRebootAction = (action: unknown): boolean => {
  if (action && typeof action === "object" && "type" in action) {
    return action.type === AppStateActionTypes.INCREMENT_REBOOT_ID;
  }

  return false;
};

// Synchronous: an error a later middleware throws, such as a refused identity write, must reach
// the caller of `dispatch` instead of becoming a rejected promise nobody awaits.
export const rebootMiddleware: Middleware<object, State> = store => next => action => {
  const result = next(action);

  if (isRebootAction(action)) {
    // Dispatched in the same synchronous tick as the reboot so React batches both
    // into one commit: the RebootProvider key change unmounts the subtree before
    // any CounterValue consumer re-renders against the wiped state, which would
    // otherwise trigger a Fabric "child already has a parent" crash.
    store.dispatch(wipeCountervalues());
  }

  return result;
};
