import type { ZcashAccount } from "@ledgerhq/coin-zcash/types";
import { ReceiveAddressSchema, type AccountReceive } from "@domain/entity-account-receive";
import { defaultAccountReceive, freshAddressDevicePath } from "../../account/accountReceive";
import { isZcashShieldedEnabled } from "../../bridge/zcashRouting";

/** The transparent address, plus the shielded one once the shielded engine derived it. */
export default function zcashAccountReceive(account: ZcashAccount): AccountReceive {
  const shieldedAddress = account.privateInfo?.shieldedAddress;
  if (!isZcashShieldedEnabled() || !shieldedAddress) return defaultAccountReceive(account);
  return {
    ...defaultAccountReceive(account),
    shielded: ReceiveAddressSchema.parse({
      address: shieldedAddress,
      verification: {
        type: "shieldedAddress",
        path: freshAddressDevicePath(account),
        address: shieldedAddress,
      },
    }),
  };
}
