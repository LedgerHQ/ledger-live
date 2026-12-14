import React from "react";
import { CompleteAccountsIntentBody } from "./CompleteAccountsIntentBody";
import type { CompleteAccountsIntentViewProps } from "./CompleteAccountsIntentView.types";
import { useCompleteAccountsIntentViewModel } from "./useCompleteAccountsIntentViewModel";

export function CompleteAccountsIntentView(props: CompleteAccountsIntentViewProps) {
  return <CompleteAccountsIntentBody {...useCompleteAccountsIntentViewModel(props)} />;
}
