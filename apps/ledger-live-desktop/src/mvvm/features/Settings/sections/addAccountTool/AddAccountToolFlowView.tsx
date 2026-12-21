import React from "react";
import { AddAccount } from "@features/flow-account-add";
import { AddAccountExecutorLWD } from "LLD/features/AddAccountDrawer/screens/AddAccountOnExecutor/AddAccountExecutorLWD";
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";
import type { useAddAccountToolFlowViewModel } from "./useAddAccountToolFlowViewModel";

type ViewModel = ReturnType<typeof useAddAccountToolFlowViewModel>;
type Props = Omit<ViewModel, "currency"> & {
  readonly currency: NonNullable<ViewModel["currency"]>;
};

export function AddAccountToolFlowView(props: Props) {
  return (
    <AddAccount
      {...props}
      sourceFlow="debug"
      Executor={AddAccountExecutorLWD}
      lock={<DeviceBlocker />}
    />
  );
}
