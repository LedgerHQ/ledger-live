export const LEGACY_ADD_ACCOUNT_FLOW = "legacy";
export const NEW_ADD_ACCOUNT_FLOW = "new";

export type AddAccountFlowKind = typeof LEGACY_ADD_ACCOUNT_FLOW | typeof NEW_ADD_ACCOUNT_FLOW;

export function addAccountFlowOf(params: object | undefined): AddAccountFlowKind {
  return params && "addAccountFlow" in params && params.addAccountFlow === NEW_ADD_ACCOUNT_FLOW
    ? NEW_ADD_ACCOUNT_FLOW
    : LEGACY_ADD_ACCOUNT_FLOW;
}
