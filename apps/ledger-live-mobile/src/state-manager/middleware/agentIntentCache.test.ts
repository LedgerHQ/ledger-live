import { isAction } from "@reduxjs/toolkit";
import {
  clearAgentIntentIdentityRecord,
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { agentIntentApi } from "@shared/api-services";
import reducers from "~/reducers";
import type { State } from "~/reducers/types";
import { createAgentIntentCacheReset } from "./agentIntentCache";

const record = mockAgentIntentIdentityRecord();
const otherRecord = {
  ...record,
  memberCredentials: { ...record.memberCredentials, pubkey: `03${"d".repeat(64)}` },
};
const setRecord = (stored: typeof record) =>
  setAgentIntentIdentityRecord({ environment: "staging", record: stored });

function setup() {
  let state: State = reducers(undefined, { type: "@@INIT" });
  const reset = jest.fn();
  const dispatch = createAgentIntentCacheReset()({
    getState: () => state,
    dispatch: reset,
  })(action => {
    if (isAction(action)) state = reducers(state, action);
    return action;
  });
  dispatch(importAgentIntentIdentity(undefined));
  return { dispatch, reset };
}

describe("createAgentIntentCacheReset", () => {
  it("should forget the agents each time the wallet uses another identity", () => {
    const { dispatch, reset } = setup();

    dispatch(setRecord(record));
    dispatch(clearAgentIntentIdentityRecord("staging"));
    dispatch(setRecord(otherRecord));

    expect(reset.mock.calls).toEqual(
      Array.from({ length: 3 }, () => [agentIntentApi.util.resetApiState()]),
    );
  });

  it("should keep the agents while the identity stays the same", () => {
    const { dispatch, reset } = setup();
    dispatch(setRecord(record));
    reset.mockClear();

    dispatch(setRecord({ ...record }));
    dispatch({ type: "other" });

    expect(reset).not.toHaveBeenCalled();
  });

  it("should keep the agents while the device has not confirmed new credentials", () => {
    const { dispatch, reset } = setup();

    dispatch(setRecord({ ...record, trustchain: null }));

    expect(reset).not.toHaveBeenCalled();
  });
});
