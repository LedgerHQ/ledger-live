import type { LooseBrand } from "@shared/schema-primitives";
import type { LooseAnyAccountId } from "@domain/entity-account";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";

export type AccountSettingsAccount = Readonly<{
  id: LooseAnyAccountId;
  type: string;
  index: number;
  currency: Readonly<{ name: string; ticker: string }> & Pick<CryptoCurrency, "explorerViews">;
  freshAddress: string;
  xpub?: LooseBrand<"Xpub"> | LooseBrand<"AccountKey">;
  freshAddressPath: string;
  blockHeight: number;
  lastSyncDate: Date;
}>;

export type AccountSettingsAdapter<TAccount extends AccountSettingsAccount> = Readonly<{
  isNameEditDisabled: boolean;
  locale: string;
  getAccountName: (account: TAccount) => string;
  getDerivationTag: (account: TAccount) => string | undefined;
  renameAccount: (account: TAccount, name: string) => void;
  removeAccount: (account: TAccount) => void;
}>;

import type { AccountSettingsEventHandler } from "../../logic/accountSettingsEvent";

export type AccountSettingsProps<TAccount extends AccountSettingsAccount> = Readonly<{
  account: TAccount;
  onEvent?: AccountSettingsEventHandler;
  adapter: AccountSettingsAdapter<TAccount>;
  isOpen: boolean;
  onClose: () => void;
  onManageAssets?: () => void;
  testID?: string;
}>;
