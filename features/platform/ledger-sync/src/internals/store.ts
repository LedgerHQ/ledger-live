import type { Store, ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector, useStore } from "react-redux";
import type { KeyRingState } from "@domain/entity-key-ring";

/** The app dispatch, which runs the key ring thunks. */
export const useLedgerSyncDispatch = useDispatch.withTypes<LedgerSyncDispatch>();

/** `useSelector` on the part of the app state this package reads. */
export const useLedgerSyncSelector = useSelector.withTypes<LedgerSyncRootState>();

/** `useStore` on the part of the app state this package reads. */
export const useLedgerSyncStore = useStore.withTypes<Store<LedgerSyncRootState>>();

/**
 * The slices this package reads: both apps mount the key ring slice under `trustchain`, and the
 * Ledger Sync api under its reducer path, and the wallet sync slice under `walletSync`.
 */
export type LedgerSyncRootState = Readonly<{
  trustchain: KeyRingState;
  /** Changes with every Cloud Sync document this instance saves: a push, a pull, a deletion. */
  walletSync?: Readonly<{ walletSyncState: unknown }>;
  ledgerSyncApi?: Readonly<{
    config: Readonly<{ online: boolean }>;
    queries?: Readonly<Record<string, Readonly<{ endpointName?: string }> | undefined>>;
  }>;
}>;

/** A dispatch that takes plain actions and thunks, as the apps' store dispatch does. */
export type LedgerSyncDispatch = ThunkDispatch<LedgerSyncRootState, unknown, UnknownAction>;
