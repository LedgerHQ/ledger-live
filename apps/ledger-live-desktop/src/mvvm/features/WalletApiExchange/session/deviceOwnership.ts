import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import { ExchangeDeviceSession } from "./exchangeDeviceSession";
import { DrawerClosedError, ExchangeDeviceBusy } from "./errors";

type Dialog =
  | { signal: AbortSignal; store: ExchangeDeviceSession }
  | { signal: AbortSignal; result: SwapUiRequest };

export class DeviceOwnership {
  private readonly signatures = new Set<() => boolean>();
  private readonly listeners = new Set<() => void>();
  private dialog: Dialog | null = null;
  private legacyOwner?: symbol;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.dialog;

  private update(dialog: Dialog | null) {
    this.dialog?.signal.removeEventListener("abort", this.abort);
    this.dialog = dialog;
    dialog?.signal.addEventListener("abort", this.abort, { once: true });
    for (const listener of this.listeners) listener();
  }

  private abort = () => {
    if (this.dialog) this.dismiss(this.dialog);
  };

  dismiss(dialog: Dialog) {
    if (this.dialog !== dialog) return;
    if ("store" in dialog) dialog.store.cancel();
    else this.update(null);
  }

  get exchanging(): boolean {
    return this.legacyOwner !== undefined || (!!this.dialog && "store" in this.dialog);
  }

  assertAvailable() {
    if (this.dialog || this.legacyOwner || Array.from(this.signatures).some(pending => pending())) {
      throw new ExchangeDeviceBusy();
    }
  }

  claimLegacyExchange() {
    this.assertAvailable();
    const owner = Symbol();
    this.legacyOwner = owner;
    return () => {
      if (this.legacyOwner === owner) this.legacyOwner = undefined;
    };
  }

  registerSignatures(pending: () => boolean) {
    this.signatures.add(pending);
    return () => {
      this.signatures.delete(pending);
    };
  }

  claimExchange(
    signal: AbortSignal,
    manifest: { id: string; name: string },
    prepare?: ConstructorParameters<typeof ExchangeDeviceSession>[3],
  ) {
    if (signal.aborted) throw new DrawerClosedError();
    this.assertAvailable();
    const store = new ExchangeDeviceSession(
      signal,
      manifest,
      result => {
        if (this.dialog && "store" in this.dialog && this.dialog.store === store) {
          this.update(result && !signal.aborted ? { signal, result } : null);
        }
      },
      prepare,
    );
    this.update({ signal, store });
    return store;
  }
}

export const deviceOwnership = new DeviceOwnership();
