import React from "react";
import { AddAccount } from "@features/flow-account-add";
import { LoadingOverlay } from "LLD/components/LoadingOverlay";
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { ExecutorDialogOpenMarker } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";
import { AddAccountExecutorLWD } from "./AddAccountExecutorLWD";
import type { AddAccountOnExecutorProps } from "./types";
import { useAddAccountOnExecutorViewModel } from "./useAddAccountOnExecutorViewModel";

const AddAccountOnExecutor = (props: AddAccountOnExecutorProps) => {
  const { flow, theme, pageVisible, onPageVisibleChange } = useAddAccountOnExecutorViewModel(props);
  return (
    <>
      {pageVisible ? null : <ExecutorDialogOpenMarker />}
      <AddAccount
        {...flow}
        Executor={AddAccountExecutorLWD}
        lock={<DeviceBlocker />}
        scanningBackground={<LoadingOverlay theme={theme} />}
        onPageVisibleChange={onPageVisibleChange}
      />
    </>
  );
};

export default AddAccountOnExecutor;
