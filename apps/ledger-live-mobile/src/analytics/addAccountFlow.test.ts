import {
  LEGACY_ADD_ACCOUNT_FLOW,
  NEW_ADD_ACCOUNT_FLOW,
  addAccountFlowOf,
} from "~/analytics/addAccountFlow";

describe("addAccountFlowOf", () => {
  it("reads the new flow from the route params", () => {
    expect(addAccountFlowOf({ addAccountFlow: NEW_ADD_ACCOUNT_FLOW })).toBe(NEW_ADD_ACCOUNT_FLOW);
  });

  it("defaults to the legacy flow", () => {
    expect(addAccountFlowOf(undefined)).toBe(LEGACY_ADD_ACCOUNT_FLOW);
    expect(addAccountFlowOf({})).toBe(LEGACY_ADD_ACCOUNT_FLOW);
    expect(addAccountFlowOf({ addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW })).toBe(
      LEGACY_ADD_ACCOUNT_FLOW,
    );
  });
});
