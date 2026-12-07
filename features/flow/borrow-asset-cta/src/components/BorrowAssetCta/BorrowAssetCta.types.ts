import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import type { BorrowEntry } from "@features/platform-borrow";

export type BorrowAssetCtaProps = Readonly<{
  fundedCurrencyTickers: ReadonlyMap<CryptoOrTokenCurrencyId, string>;
  page: string;
  onOpenBorrow: (entry: BorrowEntry) => void;
}>;
