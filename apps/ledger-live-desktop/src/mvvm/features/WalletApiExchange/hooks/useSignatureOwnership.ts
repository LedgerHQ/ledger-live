import { useLayoutEffect } from "react";
import { useStore } from "LLD/hooks/redux";
import { isModalOpened } from "~/renderer/reducers/modals";
import { deviceOwnership } from "../session/deviceOwnership";

export function useSignatureOwnership(hasPendingSignatures: () => boolean): void {
  const store = useStore();
  useLayoutEffect(
    () =>
      deviceOwnership.registerDeviceFlow(() => {
        const state = store.getState();
        return (
          hasPendingSignatures() ||
          isModalOpened(state, "MODAL_EXCHANGE_CRYPTO_DEVICE") ||
          isModalOpened(state, "MODAL_CONNECT_DEVICE") ||
          isModalOpened(state, "MODAL_SIGN_MESSAGE") ||
          isModalOpened(state, "MODAL_SIGN_TRANSACTION") ||
          isModalOpened(state, "MODAL_SIGN_RAW_TRANSACTION")
        );
      }),
    [hasPendingSignatures, store],
  );
}
