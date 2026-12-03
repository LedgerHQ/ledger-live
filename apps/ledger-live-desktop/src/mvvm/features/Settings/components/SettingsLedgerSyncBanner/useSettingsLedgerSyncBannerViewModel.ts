import useLedgerSyncEntryPointViewModel from "LLD/features/LedgerSyncEntryPoints/useLedgerSyncEntryPointViewModel";
import { EntryPoint } from "LLD/features/LedgerSyncEntryPoints/types";

export type SettingsLedgerSyncBannerViewModel = Readonly<{
  isVisible: boolean;
  onPress: () => void;
}>;

/** Same visibility rule, event and activation drawer as the Ledger Sync banner of the legacy Settings. */
export function useSettingsLedgerSyncBannerViewModel(): SettingsLedgerSyncBannerViewModel {
  const { shouldDisplayEntryPoint, onClickEntryPoint, openDrawer } =
    useLedgerSyncEntryPointViewModel({ entryPoint: EntryPoint.settings });

  const onPress = () => {
    onClickEntryPoint();
    openDrawer();
  };

  return { isVisible: shouldDisplayEntryPoint, onPress };
}
