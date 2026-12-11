import React from "react";
import { AddAccount } from "@features/flow-account-add";
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { AddAccountExecutorLWD } from "./AddAccountExecutorLWD";
import type { AddAccountOnExecutorProps } from "./types";
import { useAddAccountOnExecutorViewModel } from "./useAddAccountOnExecutorViewModel";

const AddAccountOnExecutor = (props: AddAccountOnExecutorProps) => {
  const model = useAddAccountOnExecutorViewModel(props);
  return <AddAccount {...model} Executor={AddAccountExecutorLWD} lock={<DeviceBlocker />} />;
};

export default AddAccountOnExecutor;
