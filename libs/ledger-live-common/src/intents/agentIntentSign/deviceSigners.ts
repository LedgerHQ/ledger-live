import { DeviceActionStatus } from "@ledgerhq/device-management-kit";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { DmkSignerEth } from "@ledgerhq/live-signer-evm";
import { DmkSignerSol } from "@ledgerhq/live-signer-solana";
import { mapDmkSignerError } from "../../wallet-api/Exchange/intents/shared/mapDmkSignerError";

export type DeviceSignerSession = Pick<DeviceConnectionResult, "dmk" | "sessionId">;

export type EvmDeviceSignature = { r: string; s: string; v: number };

const EVM_SIGN_FAILED = "Sign Agent Intent transaction failed";

function abortError(signal: AbortSignal): Error {
  return signal.reason instanceof Error ? signal.reason : new Error("Signing aborted");
}

export function signEvmTransactionOnSession(
  { dmk, sessionId }: DeviceSignerSession,
  derivationPath: string,
  transaction: Uint8Array,
  signal: AbortSignal,
): Promise<EvmDeviceSignature> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError(signal));
      return;
    }
    const { observable, cancel } = new DmkSignerEth(dmk, sessionId).signer.signTransaction(
      derivationPath,
      transaction,
      { skipOpenApp: true },
    );
    const subscription = observable.subscribe({
      next: state => {
        if (state.status === DeviceActionStatus.Error) {
          reject(mapDmkSignerError(state.error, EVM_SIGN_FAILED));
        } else if (state.status === DeviceActionStatus.Completed) {
          resolve(state.output);
        }
      },
      error: reject,
    });
    signal.addEventListener(
      "abort",
      () => {
        subscription.unsubscribe();
        cancel();
        reject(abortError(signal));
      },
      { once: true },
    );
  });
}

export async function signSolanaTransactionOnSession(
  { dmk, sessionId }: DeviceSignerSession,
  derivationPath: string,
  transaction: Uint8Array,
  signal: AbortSignal,
): Promise<Uint8Array> {
  if (signal.aborted) throw abortError(signal);
  const { signature } = await new DmkSignerSol(dmk, sessionId).signTransaction(
    derivationPath,
    transaction,
  );
  return new Uint8Array(signature);
}
