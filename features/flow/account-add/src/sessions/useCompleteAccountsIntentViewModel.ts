import { useCompleteAccountsView } from "@features/platform-intent-complete-accounts";
import type { CompleteAccountsIntentViewProps } from "./CompleteAccountsIntentView.types";

export function useCompleteAccountsIntentViewModel({
  jobState,
  extraProps,
}: CompleteAccountsIntentViewProps) {
  const view = useCompleteAccountsView(jobState);
  return {
    title: view.title,
    testID: view.testID,
    lock: view.lockWhileApproving ? extraProps.lock : null,
  };
}
