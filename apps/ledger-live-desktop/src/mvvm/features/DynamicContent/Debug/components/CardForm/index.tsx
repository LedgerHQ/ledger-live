import React from "react";
import type { CardFormKind } from "../../BrazeToolsDialog.types";
import type { TextForm } from "../useTextForm";
import type { CardFormField } from "./cardFormFields";
import { CardFormView } from "./CardFormView";
import { useCardFormViewModel } from "./useCardFormViewModel";

export function CardForm({
  kind,
  draft,
}: Readonly<{ kind: CardFormKind; draft: TextForm<CardFormField> }>) {
  return <CardFormView {...useCardFormViewModel(kind, draft)} />;
}
