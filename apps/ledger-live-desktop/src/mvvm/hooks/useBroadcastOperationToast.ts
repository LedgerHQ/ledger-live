import type { AccountId, AnyAccountId, OperationId } from "@ledgerhq/types-live";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@ledgerhq/lumen-ui-react";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import { setDrawer } from "~/renderer/drawers/Provider";

export type BroadcastedOperationToast = {
  operationId: OperationId;
  accountId: AnyAccountId;
  parentId?: AccountId;
  onDetailsClick: () => void;
};

export type ShowBroadcastToast = (operation: BroadcastedOperationToast) => void;

export function useBroadcastOperationToast(): ShowBroadcastToast {
  const { t } = useTranslation();

  return useCallback(
    ({ operationId, accountId, parentId, onDetailsClick }) => {
      const { id } = toast.success({
        title: t("platform.flows.broadcast.toast.title"),
        duration: 0,
        action: {
          label: t("platform.flows.broadcast.toast.cta"),
          onAction: () => {
            onDetailsClick();
            setDrawer(OperationDetails, { operationId, accountId, parentId });
            toast.dismiss(id);
          },
        },
      });
    },
    [t],
  );
}
