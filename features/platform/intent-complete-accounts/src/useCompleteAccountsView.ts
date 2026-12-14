import { useTranslation } from "@shared/i18n";
import { completeAccountsView, type CompleteAccountsViewState } from "./completeAccountsView";

export function useCompleteAccountsView(jobState: CompleteAccountsViewState | undefined) {
  const { t } = useTranslation();
  const view = completeAccountsView(jobState);
  return {
    title: t(view.titleKey),
    lockWhileApproving: view.lockWhileApproving,
    testID: view.testID,
  };
}
