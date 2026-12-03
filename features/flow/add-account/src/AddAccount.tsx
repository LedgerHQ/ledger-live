import React from "react";
import { AddAccountView } from "./AddAccountView";
import type { AddAccountFlowProps } from "./AddAccount.types";
import { CompleteSession } from "./sessions/CompleteSession";
import { ScanSession } from "./sessions/ScanSession";
import { useAddAccountFlowViewModel } from "./useAddAccountFlowViewModel";

export function AddAccount<SetupInput>(props: AddAccountFlowProps<SetupInput>) {
  const model = useAddAccountFlowViewModel(props);
  return (
    <>
      {model.scan ? <ScanSession {...model.scan} /> : null}
      {model.complete ? <CompleteSession {...model.complete} /> : null}
      <AddAccountView {...model.view} />
    </>
  );
}
