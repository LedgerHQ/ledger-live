import React from "react";
import { AddAccount } from "@features/flow-account-add";
import ModalLock from "~/components/ModalLock";
import SafeAreaView from "~/components/SafeAreaView";
import { AddAccountExecutorLWM } from "./AddAccountExecutorLWM";
import { useAddAccountOnExecutorViewModel, type Props } from "./useAddAccountOnExecutorViewModel";

const AddAccountOnExecutor = (props: Props) => {
  const model = useAddAccountOnExecutorViewModel(props);
  return (
    <SafeAreaView isFlex>
      <AddAccount {...model} Executor={AddAccountExecutorLWM} lock={<ModalLock />} />
    </SafeAreaView>
  );
};

export default AddAccountOnExecutor;
