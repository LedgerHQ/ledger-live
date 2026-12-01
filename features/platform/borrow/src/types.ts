export type BorrowMarkets = Readonly<Record<string, readonly string[]>>;

export type BorrowAssetRole = "collateral" | "loan";

export type BorrowAssetTarget = Readonly<{ role: BorrowAssetRole; currencyId: string }>;

export const BORROW_ENTRY_SOURCES = ["asset_page", "deeplink"] as const;
export type BorrowEntrySource = (typeof BORROW_ENTRY_SOURCES)[number];

export type BorrowDepositParams = Readonly<{
  intent: "deposit";
  collateralCurrencyId?: string;
  loanCurrencyId?: string;
}>;

/**
 * How Ledger Wallet opened the Borrow live app. Only the host sets `source`; the deposit params
 * are present when the entry targets the deposit flow.
 */
export type BorrowEntry = Readonly<{ source: BorrowEntrySource }> & Partial<BorrowDepositParams>;
