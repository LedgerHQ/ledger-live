import { useState } from "react";
import {
  BRAZE_TOOLS_TABS,
  type BrazeToolsDialogProps,
  type BrazeToolsDialogViewProps,
  type BrazeToolsTab,
} from "./BrazeToolsDialog.types";
import { INITIAL_CARD_FORM_VALUES } from "./components/CardForm/cardFormFields";
import { useTextForm } from "./components/useTextForm";
import { useBrazeToolsLabels } from "./useBrazeToolsLabels";

export function useBrazeToolsDialogViewModel({
  isOpen,
  onClose,
}: BrazeToolsDialogProps): BrazeToolsDialogViewProps {
  const labels = useBrazeToolsLabels();
  const [activeTab, setActiveTab] = useState<BrazeToolsTab>("Inspect");
  const cardDraft = useTextForm(INITIAL_CARD_FORM_VALUES);

  return {
    isOpen,
    title: labels.modal("title"),
    tabs: BRAZE_TOOLS_TABS.map(id => ({ id, label: labels.tabs[id] })),
    activeTab,
    cardDraft,
    onTabChange: setActiveTab,
    onClose,
  };
}
