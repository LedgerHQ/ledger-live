import React from "react";
import { Dialog, DialogBody, DialogContent } from "@ledgerhq/lumen-ui-react";
import { DeviceIntentExecutor } from "LLD/components/DeviceIntentExecutor";
import { ExchangeErrorContent } from "LLD/features/WalletApiExchange/deviceIntents/definitions";
import type {
  ExchangeDeviceSession,
  ExchangeSession,
} from "LLD/features/WalletApiExchange/session";
import { ExchangeResultDialog } from "../ExchangeResultDialog";
import {
  useExchangeDeviceDialogViewModel,
  useExchangeDeviceExecutorViewModel,
  useExchangeSession,
} from "./useExchangeDeviceDialogViewModel";

function ExchangeDeviceExecutor({
  store,
  session,
}: {
  store: ExchangeDeviceSession;
  session: ExchangeSession;
}) {
  const { job, executor, disconnectedError } = useExchangeDeviceExecutorViewModel(store, session);
  if (disconnectedError) {
    return (
      <Dialog
        open
        onOpenChange={open => {
          if (!open) executor.onUserCancel();
        }}
        height="fit"
      >
        <DialogContent onCloseAutoFocus={event => event.preventDefault()}>
          <DialogBody>
            <ExchangeErrorContent state={disconnectedError} onClose={executor.onUserCancel} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    );
  }
  switch (job.step) {
    case "start":
      return <DeviceIntentExecutor {...executor} intent={job.intent} />;
    case "confirm":
      return <DeviceIntentExecutor {...executor} intent={job.intent} />;
    case "error":
      return <DeviceIntentExecutor {...executor} intent={job.intent} />;
  }
}

function ExchangeSessionDialog({ store }: { store: ExchangeDeviceSession }) {
  const session = useExchangeSession(store);
  return session ? (
    <ExchangeDeviceExecutor key={session.id} store={store} session={session} />
  ) : null;
}

export function ExchangeDeviceDialog({ signal }: { signal: AbortSignal }) {
  const model = useExchangeDeviceDialogViewModel(signal);
  if (!model) return null;
  const { dialog, onClose } = model;
  return "store" in dialog ? (
    <ExchangeSessionDialog store={dialog.store} />
  ) : (
    <ExchangeResultDialog request={dialog.result} onClose={onClose} />
  );
}
