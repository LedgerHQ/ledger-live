import React from "react";
import { Tag } from "@ledgerhq/lumen-ui-react";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import { AccountLike } from "@ledgerhq/types-live";
import styled from "styled-components";
import useTheme from "~/renderer/hooks/useTheme";
import Box from "~/renderer/components/Box";
import Ellipsis from "~/renderer/components/Ellipsis";
import Tooltip from "~/renderer/components/Tooltip";
import CryptoCurrencyIcon from "~/renderer/components/CryptoCurrencyIcon";
import AccountTagDerivationMode from "~/renderer/components/AccountTagDerivationMode";
import { useAccountName } from "~/renderer/reducers/wallet";
type Props = {
  account: AccountLike;
  nested?: boolean;
  tag?: string;
}; // NB Inside Head to not break alignment with parent row;
// and this is in fact not seen, because we draw on top
// from AccountRowItem/index.js TokenBarIndicator
const NestedIndicator = styled.div`
  height: 44px;
  width: 28px;
`;
const Header = ({ account, nested, tag }: Props) => {
  const theme = useTheme();
  const currency = getAccountCurrency(account);
  const name = useAccountName(account);
  const color = currency.type === "CryptoCurrency" ? currency.color : theme.colors.neutral.c70;
  const title = currency.type === "CryptoCurrency" ? currency.name : "token";
  return (
    <Box
      horizontal
      ff="Inter|SemiBold"
      flow={3}
      flex={`${nested ? 42 : 30}%`}
      pr={1}
      alignItems="center"
    >
      {nested && <NestedIndicator />}
      <Box
        alignItems="center"
        justifyContent="center"
        style={{
          color,
        }}
      >
        <CryptoCurrencyIcon currency={currency} size={28} />
      </Box>
      <Box
        style={{
          flexShrink: 1,
        }}
      >
        {!nested && account.type === "Account" && (
          <Box
            style={{
              textTransform: "uppercase",
            }}
            horizontal
            fontSize={9}
            color="neutral.c70"
            alignItems="center"
          >
            {title} <AccountTagDerivationMode account={account} />
          </Box>
        )}
        <Box horizontal alignItems="center" flow={2}>
          <Tooltip delay={1200} content={name}>
            <Ellipsis fontSize={12} color="neutral.c100">
              {name}
            </Ellipsis>
          </Tooltip>
          {tag ? (
            <Tag appearance="gray" size="sm" label={tag} data-testid="account-row-tag" />
          ) : null}
        </Box>
      </Box>
    </Box>
  );
};
export default React.memo<Props>(Header);
