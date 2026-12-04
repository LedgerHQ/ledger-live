import type { Account, AccountLike } from "@ledgerhq/types-live";
import { fromCoinUI } from "../coinUI/coinUIGlue";

const TronDelegations = fromCoinUI("tron", coinUI => coinUI.accountDetail?.Delegations);

const AccountDetailDelegations = ({
  account,
  parentAccount,
}: Readonly<{ account: AccountLike; parentAccount?: Account }>) =>
  account.type === "Account" ? (
    <TronDelegations account={account} parentAccount={parentAccount} />
  ) : null;

export default AccountDetailDelegations;
