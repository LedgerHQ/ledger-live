import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "LLD/hooks/redux";
import { useTransactionAction } from "~/renderer/hooks/useConnectAppAction";
import { selectIsBuyDeviceOpen } from "LLD/features/BuyDevice/buyDeviceDialog";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { useSendFlowActions } from "../../../context/SendFlowContext";
import { useConnectedDeviceName } from "../../../hooks/useConnectedDeviceName";
import { useSendSignatureSession } from "./useSendSignatureSession";

export function useSignatureViewModel() {
  const { close } = useSendFlowActions();
  const {
    account,
    parentAccount,
    transaction,
    request: liveRequest,
    onDeviceActionResult,
    finishWithError,
    onLockedDeviceShown,
    onDeviceConfirmationShown,
    isSponsoredTransfer,
    isSettlingTransfer,
  } = useSendSignatureSession();
  const deviceName = useConnectedDeviceName();

  // An account sync rebuilds a sponsored transfer's transaction, which restarts its signing.
  const [firstTransaction, setFirstTransaction] = useState(liveRequest?.transaction ?? null);
  if (firstTransaction === null && liveRequest !== null) {
    setFirstTransaction(liveRequest.transaction);
  }
  const request = useMemo(
    () =>
      isSponsoredTransfer && liveRequest && firstTransaction
        ? { ...liveRequest, transaction: firstTransaction }
        : liveRequest,
    [isSponsoredTransfer, liveRequest, firstTransaction],
  );

  const wasBuyDeviceOpenRef = useRef(false);
  const isBuyDeviceOpen = useSelector(selectIsBuyDeviceOpen);
  const hasOnboardedDevice = useSelector(hasOnboardedDeviceSelector);

  // When BuyDevice intercept modal opens then closes without the user having connected a device,
  // close the Send flow to avoid leaving an empty modal behind
  useEffect(() => {
    if (isBuyDeviceOpen) {
      wasBuyDeviceOpenRef.current = true;
    } else if (wasBuyDeviceOpenRef.current && !hasOnboardedDevice) {
      wasBuyDeviceOpenRef.current = false;
      close();
    }
  }, [isBuyDeviceOpen, hasOnboardedDevice, close]);

  const action = useTransactionAction();

  return {
    account,
    parentAccount,
    transaction,
    action,
    request,
    onDeviceActionResult,
    finishWithError,
    onLockedDeviceShown,
    onDeviceConfirmationShown,
    isSponsoredTransfer,
    isSettlingTransfer,
    deviceName,
  };
}
