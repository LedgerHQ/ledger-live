import type { VerifyAddressTracking } from "../../types";

export type AddressDisplayedProps = Readonly<{
  /** Back to the address, for the user to copy it and compare it with the device. */
  onGotIt: () => void;
  /** The verification's receive properties, from the intent's `extraProps`. */
  tracking: VerifyAddressTracking;
}>;
