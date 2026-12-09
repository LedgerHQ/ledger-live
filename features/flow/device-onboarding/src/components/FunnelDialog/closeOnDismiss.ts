/** The dialog's `onOpenChange` raises `onClose` only when it asks to close. */
export function closeOnDismiss(onClose: () => void) {
  return (open: boolean) => {
    if (!open) onClose();
  };
}
