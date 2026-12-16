import { combineReducers, configureStore, isAction } from "@reduxjs/toolkit";
import agentIntentIdentityReducer, {
  clearAgentIntentIdentityRecord,
  readPersistedAgentIntentIdentity,
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { createAgentIntentIdentityPersistence } from "./agentIntentIdentity";

const rootReducer = combineReducers({ agentIntentIdentity: agentIntentIdentityReducer });
const production = mockAgentIntentIdentityRecord();
const staging = mockAgentIntentIdentityRecord();
const setProduction = setAgentIntentIdentityRecord({
  environment: "production",
  record: production,
});
const setStaging = setAgentIntentIdentityRecord({ environment: "staging", record: staging });

// Like the DevTools instrumentation: `replace` sets the state outside the middleware.
function setup() {
  const save = jest.fn();
  let state = rootReducer(undefined, { type: "@@INIT" });
  const reduce = (action: unknown) => {
    if (isAction(action)) state = rootReducer(state, { ...action });
    return action;
  };
  const dispatch = createAgentIntentIdentityPersistence(save)({
    getState: () => state,
    dispatch: jest.fn(),
  })(reduce);
  return {
    save,
    dispatch,
    getState: () => state,
    replace: (replaced: typeof state) => {
      state = replaced;
    },
  };
}

describe("createAgentIntentIdentityPersistence", () => {
  it("should store the identity after an action that changes it", () => {
    const { dispatch, save } = setup();
    dispatch(importAgentIntentIdentity(undefined));

    dispatch(setProduction);

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith({ production });
  });

  it("should not store the identity it was hydrated with", () => {
    const { dispatch, save } = setup();

    dispatch(importAgentIntentIdentity({ production }));

    expect(save).not.toHaveBeenCalled();
  });

  it("should not store for an action that leaves the identity unchanged", () => {
    const { dispatch, save } = setup();
    dispatch(importAgentIntentIdentity(undefined));

    dispatch({ type: "other/action" });

    expect(save).not.toHaveBeenCalled();
  });

  it("should store from the live actions, whatever state DevTools replaced", () => {
    const { dispatch, save, getState, replace } = setup();
    dispatch(importAgentIntentIdentity(undefined));
    const hydratedEmpty = getState();
    dispatch(setProduction);

    replace(hydratedEmpty);
    dispatch({ type: "other/action" });
    dispatch(setStaging);

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ production, staging });
  });

  it("should store an action dispatched while DevTools shows a past state", () => {
    const { dispatch, save, getState, replace } = setup();
    dispatch(importAgentIntentIdentity(undefined));
    dispatch(setProduction);
    const present = getState();
    dispatch(clearAgentIntentIdentityRecord("production"));
    replace(present);

    dispatch(setStaging);

    expect(save).toHaveBeenLastCalledWith({ staging });
  });

  it("should answer the persisted identity from the live actions, whatever state DevTools replaced", () => {
    const { dispatch, getState, replace } = setup();
    dispatch(importAgentIntentIdentity(undefined));
    const hydratedEmpty = getState();
    dispatch(setProduction);

    replace(hydratedEmpty);

    expect(readPersistedAgentIntentIdentity(dispatch)).toEqual({ production });
  });

  it("should not apply an action whose write fails", () => {
    const failure = new Error("MMKV refused the write");
    const save = jest.fn(() => {
      throw failure;
    });
    const store = configureStore({
      reducer: rootReducer,
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(createAgentIntentIdentityPersistence(save)),
    });
    store.dispatch(importAgentIntentIdentity(undefined));
    const before = store.getState();

    expect(() => store.dispatch(setProduction)).toThrow(failure);
    expect(store.getState()).toBe(before);
  });
});
