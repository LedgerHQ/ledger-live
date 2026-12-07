import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";

const USER_CANCEL_STATUS = 0x6985;

export function toUserRefusedOnDevice(error: unknown): UserRefusedOnDevice | null {
  const err = error as { name?: string; statusCode?: number } | null | undefined;
  return err?.name === "TransportStatusError" && err.statusCode === USER_CANCEL_STATUS
    ? new UserRefusedOnDevice("errors.UserRefusedOnDevice.description")
    : null;
}
