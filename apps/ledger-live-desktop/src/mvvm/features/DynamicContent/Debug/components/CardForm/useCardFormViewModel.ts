import { useLocalBrazeCards } from "../../useLocalBrazeCards";
import type { CardFormKind } from "../../BrazeToolsDialog.types";
import { useBrazeToolsLabels } from "../../useBrazeToolsLabels";
import type { TextForm } from "../useTextForm";
import type { CardFormViewProps } from "./CardFormView";
import { getCardFormFields, type CardFormField } from "./cardFormFields";

export function useCardFormViewModel(
  kind: CardFormKind,
  draft: TextForm<CardFormField>,
): CardFormViewProps {
  const labels = useBrazeToolsLabels();
  const { values, field, reset } = draft;
  const cards = useLocalBrazeCards();

  const addCard = {
    PortfolioContentCard: cards.addLocalPortfolioCard,
    BottomPortfolioContentCard: cards.addLocalBottomPortfolioCard,
    ActionContentCard: cards.addLocalActionCard,
    NotificationContentCard: cards.addLocalNotificationCard,
  }[kind];

  return {
    fields: getCardFormFields(kind).map(({ field: id, placeholder, labelKey, label, type }) =>
      field(id, labelKey ? labels.modal(`fields.${labelKey}`) : (label ?? id), placeholder, type),
    ),
    addLabel: `${labels.modal("add")} ${labels.tabs[kind]}`,
    dismissLabel: labels.modal("dismiss"),
    onAdd: () => {
      addCard({ ...values, order: values.order === "" ? undefined : Number(values.order) });
      reset();
    },
    onDismiss: cards.dismissLocalCards,
  };
}
