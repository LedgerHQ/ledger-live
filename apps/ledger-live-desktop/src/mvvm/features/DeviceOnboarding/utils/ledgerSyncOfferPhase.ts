import type { SyncOfferPhase } from "@features/flow-device-onboarding/web";
import type { LedgerSyncActivationStatus } from "../hooks/useLedgerSyncActivation";

const phaseByStatus: Record<LedgerSyncActivationStatus, SyncOfferPhase> = {
  idle: "offer",
  running: "offer",
  abandoned: "offer",
  synchronizing: "synchronizing",
  success: "success",
};

export const ledgerSyncOfferPhase = (status: LedgerSyncActivationStatus): SyncOfferPhase =>
  phaseByStatus[status];
