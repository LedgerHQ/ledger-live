import { useCallback, useState } from "react";
import { useHardReset } from "~/renderer/reset";

export type HardResetViewProps = Readonly<{
  isDialogOpen: boolean;
  isResetting: boolean;
  onOpenDialog: () => void;
  onCloseDialog: () => void;
  onConfirm: () => Promise<void>;
}>;

export function useHardResetViewModel(): HardResetViewProps {
  const hardReset = useHardReset();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const onOpenDialog = useCallback(() => setIsDialogOpen(true), []);

  const onCloseDialog = useCallback(() => {
    if (!isResetting) setIsDialogOpen(false);
  }, [isResetting]);

  const onConfirm = useCallback(async () => {
    setIsResetting(true);
    try {
      await hardReset();
    } catch {
      setIsResetting(false);
    }
  }, [hardReset]);

  return { isDialogOpen, isResetting, onOpenDialog, onCloseDialog, onConfirm };
}
