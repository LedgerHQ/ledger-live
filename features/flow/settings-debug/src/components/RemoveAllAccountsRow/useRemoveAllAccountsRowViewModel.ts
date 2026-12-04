import { useState } from "react";
import { useRemoveAllAccountsRowLabels } from "../../copy/useRemoveAllAccountsRowLabels";
import type { RemoveAllAccountsRowProps } from "./RemoveAllAccountsRow.types";
import type { RemoveAllAccountsRowViewProps } from "./RemoveAllAccountsRowView.types";

type RemovalStatus = "idle" | "confirming" | "removing";

export function useRemoveAllAccountsRowViewModel({
  removeAllAccounts,
  testID = "settings-debug-remove-all-accounts",
}: RemoveAllAccountsRowProps): RemoveAllAccountsRowViewProps {
  const labels = useRemoveAllAccountsRowLabels();
  const [status, setStatus] = useState<RemovalStatus>("idle");
  const isRemoving = status === "removing";

  const remove = async () => {
    setStatus("removing");
    try {
      await removeAllAccounts();
    } finally {
      setStatus("idle");
    }
  };

  const row: RemoveAllAccountsRowViewProps["row"] = {
    title: labels.title,
    description: labels.description,
    tag: { label: labels.destructive, appearance: "warning" },
    trailing: { type: "button", label: labels.button, onSelect: () => setStatus("confirming") },
    testID,
  };

  const confirm: RemoveAllAccountsRowViewProps["confirm"] = {
    isOpen: status !== "idle",
    labels: labels.confirm,
    isConfirming: isRemoving,
    onConfirm: () => {
      if (status === "confirming") void remove();
    },
    onCancel: () => {
      if (!isRemoving) setStatus("idle");
    },
    testID: `${testID}-confirm`,
    confirmTestID: `${testID}-confirm-remove`,
    cancelTestID: `${testID}-confirm-cancel`,
  };

  return { row, confirm };
}
