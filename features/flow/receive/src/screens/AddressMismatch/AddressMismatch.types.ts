import type { VerifyAddressTracking } from "../../types";

export type AddressMismatchProps = Readonly<{
  /** Opens Ledger Support. The screen stays, so the warning is still shown on return. */
  onContactSupport: () => void;
  onClose: () => void;
  /** The verification's receive properties, from the intent's `extraProps`. */
  tracking: VerifyAddressTracking;
}>;
