import { LEGACY_ADD_ACCOUNT_FLOW, NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import getAddAccountsMetadata from "./addAccounts";

const flowsOf = (metadata: ReturnType<typeof getAddAccountsMetadata>) =>
  new Set(
    Object.values(metadata).flatMap(actions =>
      Object.values(actions).map(({ payload }) => payload.addAccountFlow),
    ),
  );

describe("getAddAccountsMetadata", () => {
  it("marks every event as the legacy flow by default", () => {
    expect(flowsOf(getAddAccountsMetadata("Accounts"))).toEqual(new Set([LEGACY_ADD_ACCOUNT_FLOW]));
  });

  it("marks every event as the flow that ran", () => {
    expect(flowsOf(getAddAccountsMetadata("Accounts", NEW_ADD_ACCOUNT_FLOW))).toEqual(
      new Set([NEW_ADD_ACCOUNT_FLOW]),
    );
  });
});
