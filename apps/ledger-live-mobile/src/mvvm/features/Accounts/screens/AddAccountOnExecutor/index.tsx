import React from "react";
import { BottomSheetModalProvider } from "@ledgerhq/lumen-ui-rnative";
import { AddAccount } from "@features/flow-account-add";
import ModalLock from "~/components/ModalLock";
import SafeAreaView from "~/components/SafeAreaView";
import { AddAccountExecutorLWM } from "./AddAccountExecutorLWM";
import { ScanBackground } from "./ScanBackground";
import { useAddAccountOnExecutorViewModel, type Props } from "./useAddAccountOnExecutorViewModel";

const AddAccountOnExecutor = (props: Props) => {
  const { isReady, headerHeight, flow } = useAddAccountOnExecutorViewModel(props);
  if (!isReady) return null;
  return (
    <BottomSheetModalProvider>
      <SafeAreaView isFlex edges={["left", "right", "bottom"]} style={{ paddingTop: headerHeight }}>
        <AddAccount
          {...flow}
          Executor={AddAccountExecutorLWM}
          lock={<ModalLock />}
          scanningBackground={<ScanBackground />}
        />
      </SafeAreaView>
    </BottomSheetModalProvider>
  );
};

export default AddAccountOnExecutor;
