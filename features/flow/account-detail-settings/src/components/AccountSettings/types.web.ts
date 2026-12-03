import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountSettingsEventHandler } from "../../logic/accountSettingsEvent";
import type { AdvancedLogs } from "../../logic/buildAdvancedLogs";

export type AccountSettingsAccount = Readonly<{
  id: string;
  type: string;
  index: number;
  currency: Readonly<{ name: string; ticker: string }> & Pick<CryptoCurrency, "explorerViews">;
  freshAddress: string;
}>;

export type AccountSettingsAdapter<TAccount extends AccountSettingsAccount> = Readonly<{
  isNameEditDisabled: boolean;
  getAccountName: (account: TAccount) => string;
  getAdvancedLogs: (account: TAccount) => AdvancedLogs;
  renameAccount: (account: TAccount, name: string) => void;
  removeAccount: (account: TAccount) => void;
}>;

export type AccountSettingsProps<TAccount extends AccountSettingsAccount> = Readonly<{
  account: TAccount;
  onEvent?: AccountSettingsEventHandler;
  adapter: AccountSettingsAdapter<TAccount>;
  isOpen: boolean;
  onClose: () => void;
  onManageAssets?: () => void;
  testID?: string;
}>;
