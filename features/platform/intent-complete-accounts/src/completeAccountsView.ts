export type CompleteAccountsViewItem = Readonly<{
  state: Readonly<{ type: string }>;
}>;

export type CompleteAccountsViewState = Readonly<{
  type: string;
  items: readonly CompleteAccountsViewItem[];
}>;

export type CompleteAccountsView = Readonly<{
  title: string;
  lockWhileApproving: boolean;
  testID: string;
}>;

const APPROVE_TITLE = "Approve on your device…";
const COMPLETING_TITLE = "Completing accounts…";

export function completeAccountsView(
  jobState: CompleteAccountsViewState | undefined,
): CompleteAccountsView {
  const awaitingApproval =
    jobState?.type === "scanning" && jobState.items.at(-1)?.state.type === "awaiting-approval";
  return {
    title: awaitingApproval ? APPROVE_TITLE : COMPLETING_TITLE,
    lockWhileApproving: awaitingApproval,
    testID: `account-completion-${jobState?.type ?? "pending"}`,
  };
}
