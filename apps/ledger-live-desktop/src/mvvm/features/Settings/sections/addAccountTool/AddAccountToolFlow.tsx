import React from "react";
import type { AddAccountToolFlowProps } from "@features/flow-settings-debug/web";
import { AddAccountToolFlowView } from "./AddAccountToolFlowView";
import { useAddAccountToolFlowViewModel } from "./useAddAccountToolFlowViewModel";

/** The Add Account flow of a currency on the Device Intent Executor, with the app's account data. */
export function AddAccountToolFlow(props: AddAccountToolFlowProps) {
  const { currency, ...viewModel } = useAddAccountToolFlowViewModel(props);
  if (!currency) return null;
  return <AddAccountToolFlowView currency={currency} {...viewModel} />;
}
