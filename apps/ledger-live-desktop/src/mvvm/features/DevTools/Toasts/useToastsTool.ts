import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { DevToolsConfig } from "@devtools/shell";
import { useSelector } from "LLD/hooks/redux";
import { useBroadcastOperationToast } from "LLD/hooks/useBroadcastOperationToast";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";

type ToastsToolProps = Extract<DevToolsConfig[number], { id: "toasts" }>["config"];

/** Binds the toasts devtool to the real broadcast toast and one operation of the user's accounts. */
export function useToastsTool(): ToastsToolProps {
  const { t } = useTranslation();
  const accounts = useSelector(flattenAccountsSelector);
  const showBroadcastToast = useBroadcastOperationToast();

  return useMemo(() => {
    const account = accounts.find(candidate => candidate.operations.length > 0);
    const operation = account?.operations[0];

    if (!account || !operation) {
      return {
        broadcast: {
          onShow: () => undefined,
          unavailableReason: t("settings.developer.devTools.toasts.noOperation"),
        },
      };
    }

    return {
      broadcast: {
        onShow: () =>
          showBroadcastToast({
            operationId: operation.id,
            accountId: account.id,
            parentId: account.type === "TokenAccount" ? account.parentId : undefined,
            onDetailsClick: () => undefined,
          }),
        unavailableReason: null,
      },
    };
  }, [accounts, showBroadcastToast, t]);
}
