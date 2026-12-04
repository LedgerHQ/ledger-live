export type CompleteAccountsViewItem = Readonly<{
  state: Readonly<{ type: string }>;
}>;

export type CompleteAccountsViewState = Readonly<{
  type: string;
  items: readonly CompleteAccountsViewItem[];
}>;

export const COMPLETE_ACCOUNTS_APPROVE_TITLE_KEY = "addAccount.completion.approve";
export const COMPLETE_ACCOUNTS_PENDING_TITLE_KEY = "addAccount.completion.pending";

export type CompleteAccountsTitleKey =
  | typeof COMPLETE_ACCOUNTS_APPROVE_TITLE_KEY
  | typeof COMPLETE_ACCOUNTS_PENDING_TITLE_KEY;

export type CompleteAccountsView = Readonly<{
  titleKey: CompleteAccountsTitleKey;
  lockWhileApproving: boolean;
  testID: string;
}>;

export function completeAccountsView(
  jobState: CompleteAccountsViewState | undefined,
): CompleteAccountsView {
  const awaitingApproval =
    jobState?.type === "scanning" && jobState.items.at(-1)?.state.type === "awaiting-approval";
  return {
    titleKey: awaitingApproval
      ? COMPLETE_ACCOUNTS_APPROVE_TITLE_KEY
      : COMPLETE_ACCOUNTS_PENDING_TITLE_KEY,
    lockWhileApproving: awaitingApproval,
    testID: `account-completion-${jobState?.type ?? "pending"}`,
  };
}
