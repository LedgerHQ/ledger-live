/** The Ledger Wallet ids of the device models the DMK supports. */
export const LedgerDeviceModelId = {
  nanoS: "nanoS",
  nanoSP: "nanoSP",
  nanoX: "nanoX",
  stax: "stax",
  europa: "europa",
  apex: "apex",
} as const;

export type LedgerDeviceModelId = (typeof LedgerDeviceModelId)[keyof typeof LedgerDeviceModelId];
