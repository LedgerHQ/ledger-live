import React, { useEffect } from "react";
import { AddAccountView } from "./AddAccountView";
import type { AddAccountFlowProps } from "./AddAccount.types";
import { CompleteSession } from "./sessions/CompleteSession";
import { ScanSession } from "./sessions/ScanSession";
import { useAddAccountFlowViewModel } from "./useAddAccountFlowViewModel";

export function AddAccount<SetupInput, Flow extends string>(
  props: AddAccountFlowProps<SetupInput, Flow>,
) {
  const { onPageVisibleChange } = props;
  const model = useAddAccountFlowViewModel(props);
  const pageVisible =
    model.view.visible || model.view.scanning !== null || Boolean(model.view.intro);
  useEffect(() => {
    onPageVisibleChange?.(pageVisible);
  }, [onPageVisibleChange, pageVisible]);
  return (
    <>
      {model.scan ? <ScanSession {...model.scan} /> : null}
      {model.complete ? <CompleteSession {...model.complete} /> : null}
      <AddAccountView {...model.view} scanningBackground={props.scanningBackground} />
    </>
  );
}
