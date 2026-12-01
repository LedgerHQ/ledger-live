import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useAccountDetailFeature } from "@features/flow-account-detail";
import { getFrozenTokens } from "@ledgerhq/live-common/families/xrp/tokens";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import { FrozenTokensBanner } from "./components/FrozenTokensBanner";

type Props = Readonly<{
  account: Account | TokenAccount;
  parentAccount?: Account | null;
}>;

export default function AccountSubHeader({ account, parentAccount }: Props) {
  const mainAccount = account.type === "TokenAccount" ? parentAccount : account;
  const isAccountDetailEnabled = useAccountDetailFeature(mainAccount?.currency.id);

  const frozenTokens =
    account.type === "TokenAccount"
      ? getFrozenTokens([account], parentAccount)
      : getFrozenTokens(account.subAccounts ?? [], account);

  if (frozenTokens.length === 0) return null;
  if (isAccountDetailEnabled) return <FrozenTokensBanner tokens={frozenTokens} />;

  return (
    <Box lx={{ marginHorizontal: "s16", marginTop: "s16" }}>
      <FrozenTokensBanner tokens={frozenTokens} />
    </Box>
  );
}
