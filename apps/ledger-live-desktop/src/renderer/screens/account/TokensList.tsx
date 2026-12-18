import React, { useCallback, useState, memo } from "react";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useTranslation } from "react-i18next";
import { getAccountCurrency, listSubAccounts } from "@ledgerhq/live-common/account/helpers";
import styled from "styled-components";
import { useNavigate } from "react-router";
import { getAccountUrl } from "~/renderer/utils";
import { Account, AccountLike } from "@ledgerhq/types-live";
import Box from "~/renderer/components/Box";
import Text from "~/renderer/components/Text";
import IconPlus from "~/renderer/icons/Plus";
import TokenRow from "~/renderer/components/TokenRow";
import Button from "~/renderer/components/Button";
import { supportLinkByTokenType } from "~/config/urls";
import LabelWithExternalIcon from "~/renderer/components/LabelWithExternalIcon";
import { openURL } from "~/renderer/linking";
import { track } from "@shared/analytics";
import { RECEIVE_SOURCE_PAGE } from "LLD/features/Receive/types";
import AccountContextMenu from "~/renderer/components/ContextMenu/AccountContextMenu";
import { useTimeRange } from "~/renderer/actions/settings";
import TableContainer, { TableHeader } from "~/renderer/components/TableContainer";
import AngleDown from "~/renderer/icons/AngleDown";
import { useLLDCoinFamily } from "~/renderer/families";
import { useTokenTypes } from "~/renderer/families/useTokenTypes";
import { blacklistedTokenIdsSelector } from "~/renderer/reducers/settings";
import { openReceiveFlow } from "LLD/features/Receive";

type Props = {
  account: Account;
};

export default memo<Props>(TokensList);
function TokensList({ account }: Props) {
  const { t } = useTranslation();
  const blacklistedTokenIds = useSelector(blacklistedTokenIdsSelector);
  const [range] = useTimeRange();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const onAccountClick = useCallback(
    (account: AccountLike, parentAccount: Account) => {
      navigate(getAccountUrl(account.id, parentAccount.id), {
        state: {
          source: "tokens list",
        },
      });
    },
    [navigate],
  );
  const onReceiveClick = useCallback(() => {
    dispatch(
      openReceiveFlow({
        target: { accountId: account.id, assetId: account.currency.id },
        receiveTokenMode: true,
        sourcePage: RECEIVE_SOURCE_PAGE.ACCOUNT_PAGE,
      }),
    );
  }, [dispatch, account]);
  const [collapsed, setCollapsed] = useState(true);
  const toggleCollapse = useCallback(() => setCollapsed(s => !s), []);
  const { currency } = account;
  const family = currency.family;
  // Pass undefined when we're about to bail out so the hook returns the empty fallback instead of
  // triggering a dynamic import + Suspense for a component that immediately renders null.
  const specific = useLLDCoinFamily(account.subAccounts ? family : undefined);
  const tokenTypes = useTokenTypes(account.subAccounts ? currency : undefined);
  if (!account.subAccounts) return null;

  const subAccounts = listSubAccounts(account).filter(subAccount => {
    return !blacklistedTokenIds.includes(getAccountCurrency(subAccount).id);
  });

  const isTokenAccount = tokenTypes.length > 0;
  const isEmpty = subAccounts.length === 0;
  const shouldSliceList = subAccounts.length >= 5;
  if (!isTokenAccount && isEmpty) return null;
  const url = isTokenAccount
    ? // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      supportLinkByTokenType[tokenTypes[0] as keyof typeof supportLinkByTokenType]
    : null;
  const hasSpecificTokenWording = specific.tokenList?.hasSpecificTokenWording;
  const ReceiveButtonComponent = specific.tokenList?.ReceiveButton || ReceiveButton;
  const titleLabel = t(hasSpecificTokenWording ? `tokensList.${family}.title` : "tokensList.title");
  const placeholderLabel = t(
    hasSpecificTokenWording ? `tokensList.${family}.placeholder` : "tokensList.placeholder",
    {
      currencyName: currency.name,
    },
  );
  const linkLabel = t(hasSpecificTokenWording ? `tokensList.${family}.link` : "tokensList.link");
  const translationMap = {
    see: hasSpecificTokenWording
      ? `tokensList.${currency.family}.seeTokens`
      : `tokensList.seeTokens`,
    hide: hasSpecificTokenWording
      ? `tokensList.${currency.family}.hideTokens`
      : `tokensList.hideTokens`,
  };
  return (
    <TableContainer id="tokens-list" mb={50}>
      <TableHeader title={isTokenAccount ? titleLabel : t("subAccounts.title")}>
        {!isEmpty && isTokenAccount && (
          <ReceiveButtonComponent onClick={onReceiveClick} account={account} />
        )}
      </TableHeader>
      {isEmpty && (
        <EmptyState>
          <Placeholder>
            {url ? (
              <Text color="neutral.c80" ff="Inter|SemiBold" fontSize={4}>
                {placeholderLabel}
                &nbsp;
                <LabelWithExternalIcon
                  color="wallet"
                  ff="Inter|SemiBold"
                  onClick={() => {
                    if (url) {
                      openURL(url);
                      track(`More info on Manage ${tokenTypes[0]} tokens`);
                    }
                  }}
                  label={linkLabel}
                />
              </Text>
            ) : null}
          </Placeholder>
          <ReceiveButtonComponent onClick={onReceiveClick} account={account} />
        </EmptyState>
      )}
      {subAccounts.slice(0, shouldSliceList && collapsed ? 3 : subAccounts.length).map(token => {
        const tagKey = specific.getAssetTagI18nKey?.(token, account);
        return (
          <AccountContextMenu key={token.id} account={token} parentAccount={account}>
            <TokenRow
              range={range}
              account={token}
              parentAccount={account}
              onClick={onAccountClick}
              tag={tagKey ? t(tagKey) : undefined}
              disableRounding
            />
          </AccountContextMenu>
        );
      })}
      {shouldSliceList && (
        <TokenShowMoreIndicator
          expanded={!collapsed}
          onClick={toggleCollapse}
          data-testid="account-tokens-show-all-button"
        >
          <Box horizontal alignContent="center" justifyContent="center">
            <Text color="wallet" ff="Inter|SemiBold" fontSize={4}>
              {t(translationMap[collapsed ? "see" : "hide"], {
                tokenCount: subAccounts.length,
              })}
            </Text>
            <IconAngleDown expanded={!collapsed}>
              <AngleDown size={16} />
            </IconAngleDown>
          </Box>
        </TokenShowMoreIndicator>
      )}
    </TableContainer>
  );
}

// Fixme Temporarily hiding the receive token button
function ReceiveButton(props: { account: Account; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Button small primary onClick={props.onClick}>
      <Box horizontal flow={1} alignItems="center">
        <IconPlus size={12} />
        <Box>{t("tokensList.cta")}</Box>
      </Box>
    </Button>
  );
}
const EmptyState = styled.div`
  padding: 15px 20px;
  border-radius: 4px;
  display: flex;
  flex-direction: row;
  align-items: center;
  > :first-child {
    flex: 1;
  }
  > :nth-child(2) {
    align-self: center;
  }
`;
const Placeholder = styled.div`
  flex-direction: column;
  display: flex;
  padding-right: 50px;
`;
export const TokenShowMoreIndicator = styled(Button)<{ expanded?: boolean }>`
  display: flex;
  color: ${p => p.theme.colors.wallet};
  align-items: center;
  justify-content: center;
  border-top: 1px solid ${p => p.theme.colors.neutral.c40};
  background: ${p => p.theme.colors.background.card};
  border-radius: 0px 0px 4px 4px;
  height: 44px;
  text-align: center;
  padding: 0;
  &:hover ${Text} {
    text-decoration: underline;
  }
  &:hover {
    background-color: initial;
  }
  > :nth-child(2) {
    margin-left: 8px;
    transform: rotate(${p => (p.expanded ? "180deg" : "0deg")});
  }
`;
export const IconAngleDown = styled.div<{
  expanded?: boolean;
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  transform: ${p => (p.expanded ? "rotate(180deg)" : "rotate(0deg)")};
`;
