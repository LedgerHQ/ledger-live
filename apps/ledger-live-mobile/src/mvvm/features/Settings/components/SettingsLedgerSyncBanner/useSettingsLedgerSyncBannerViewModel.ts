import useLedgerSyncEntryPointViewModel from "LLM/features/LedgerSyncEntryPoint/useLedgerSyncEntryPointViewModel";
import { EntryPoint } from "LLM/features/LedgerSyncEntryPoint/types";

const TRACKING_PAGE = "Settings";

export type SettingsLedgerSyncBannerViewModel = Readonly<{
  isVisible: boolean;
  isActivationDrawerOpen: boolean;
  onActivateLedgerSync: () => void;
  onCloseActivationDrawer: () => void;
}>;

/** Same visibility rule, event and activation drawer as the Ledger Sync banner of the legacy home. */
export function useSettingsLedgerSyncBannerViewModel(): SettingsLedgerSyncBannerViewModel {
  const {
    shouldDisplayEntryPoint,
    onClickEntryPoint,
    isActivationDrawerVisible,
    openActivationDrawer,
    closeActivationDrawer,
  } = useLedgerSyncEntryPointViewModel({ entryPoint: EntryPoint.settings, page: TRACKING_PAGE });

  const onActivateLedgerSync = () => {
    onClickEntryPoint({ page: TRACKING_PAGE });
    openActivationDrawer();
  };

  return {
    isVisible: shouldDisplayEntryPoint,
    isActivationDrawerOpen: isActivationDrawerVisible,
    onActivateLedgerSync,
    onCloseActivationDrawer: closeActivationDrawer,
  };
}
