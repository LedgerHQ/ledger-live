import { useCardanoFamilyPools } from "@ledgerhq/live-common/families/cardano/react";
import {
  StakePool,
  fetchPoolDetails,
  getLedgerPoolIds,
} from "@ledgerhq/live-common/families/cardano/staking";
import { CardanoDelegation } from "@ledgerhq/live-common/families/cardano/types";
import { TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { Account } from "@ledgerhq/types-live";
import { TFunction } from "i18next";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import BigSpinner from "~/renderer/components/BigSpinner";
import Box from "~/renderer/components/Box";
import ValidatorSearchInput from "~/renderer/components/Delegation/ValidatorSearchInput";
import Text from "~/renderer/components/Text";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import IconAngleDown from "~/renderer/icons/AngleDown";
import ScrollLoadingList from "../ScrollLoadingList";
import ValidatorRow from "./ValidatorRow";

type Props = {
  t: TFunction;
  account: Account;
  status: TransactionStatus;
  delegation?: CardanoDelegation;
  onChangeValidator: (a: StakePool) => void;
  selectedPoolId: string;
};

export function concatUserAndLedgerPoolIds(
  userLastUsedPool: string | undefined,
  ledgerPoolIds: readonly string[],
): string[] {
  return userLastUsedPool ? [userLastUsedPool, ...ledgerPoolIds] : [...ledgerPoolIds];
}

const ValidatorField = ({ account, delegation, onChangeValidator, selectedPoolId }: Props) => {
  const unit = useAccountUnit(account);
  const [showAll, setShowAll] = useState(false);
  const [userAndLedgerPools, setUserAndLedgerPools] = useState<Array<StakePool>>([]);
  const [userAndLedgerPoolsLoading, setUserAndLedgerPoolsLoading] = useState(false);
  const [currentSelectedPool, setCurrentSelectedPool] = useState<StakePool | undefined>(undefined);
  const { pools, searchQuery, setSearchQuery, onScrollEndReached, isSearching, isPaginating } =
    useCardanoFamilyPools(account.currency);

  const ledgerPoolIds = useMemo(() => getLedgerPoolIds(account.currency), [account.currency]);
  const userAndLedgerPoolIds = concatUserAndLedgerPoolIds(delegation?.poolId, ledgerPoolIds);

  useEffect(() => {
    setUserAndLedgerPoolsLoading(true);
    fetchPoolDetails(account.currency, userAndLedgerPoolIds).then(poolDetails => {
      setUserAndLedgerPools(poolDetails.pools);
      // An unknown or retired pool id comes back with no details at all.
      const [firstPool] = poolDetails.pools;
      if (firstPool) onChangeValidator(firstPool);
      setUserAndLedgerPoolsLoading(false);
    });
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const selectedPool =
      pools.find(p => p.poolId === selectedPoolId) ||
      userAndLedgerPools.find(pool => pool.poolId === selectedPoolId);

    if (selectedPool) {
      setCurrentSelectedPool(selectedPool);
      if (pools.some(p => p.poolId === selectedPoolId)) {
        onChangeValidator(selectedPool);
      }
    }

    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPoolId]);

  const onSearch = useCallback(
    (evt: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(evt.target.value),
    [setSearchQuery],
  );
  const collapsedPool = currentSelectedPool ?? userAndLedgerPools[0];
  const collapsedPools = collapsedPool ? [collapsedPool] : [];

  const renderItem = (validator: StakePool, validatorIdx: number) => {
    return (
      <ValidatorRow
        currency={account.currency}
        ledgerPoolIds={ledgerPoolIds}
        key={validatorIdx + validator.poolId}
        pool={validator}
        unit={unit}
        active={
          selectedPoolId === validator.poolId ||
          (validator.poolId === delegation?.poolId && validator.poolId === selectedPoolId)
        }
        onClick={onChangeValidator}
      />
    );
  };

  return (
    <>
      {showAll && <ValidatorSearchInput noMargin={true} search={searchQuery} onSearch={onSearch} />}
      <ValidatorsFieldContainer>
        <Box p={1} data-testid="validator-list">
          {(showAll && isSearching) ||
          (!showAll && userAndLedgerPoolsLoading) ||
          (!showAll && !pools.length) ? (
            <Box flex={1} py={3} alignItems="center" justifyContent="center">
              <BigSpinner size={35} />
            </Box>
          ) : (
            <ScrollLoadingList
              data={
                showAll
                  ? [
                      ...userAndLedgerPools,
                      ...pools.filter(p => p && !userAndLedgerPoolIds.includes(p.poolId)),
                    ]
                  : collapsedPools
              }
              style={{
                flex: showAll ? "1 0 256px" : "1 0 64px",
                marginBottom: 0,
                paddingLeft: 0,
              }}
              renderItem={renderItem}
              noResultPlaceholder={null}
              fetchPoolsFromNextPage={onScrollEndReached}
              search={searchQuery}
              isPaginating={isPaginating}
            />
          )}
        </Box>
        <SeeAllButton expanded={showAll} onClick={() => setShowAll(shown => !shown)}>
          <Text color="wallet" ff="Inter|SemiBold" fontSize={4}>
            <Trans i18nKey={showAll ? "distribution.showLess" : "distribution.showAll"} />
          </Text>
          <IconAngleDown size={16} />
        </SeeAllButton>
      </ValidatorsFieldContainer>
    </>
  );
};

const ValidatorsFieldContainer = styled(Box)`
  border: 1px solid ${p => p.theme.colors.neutral.c40};
  border-radius: 4px;
`;

const SeeAllButton = styled.div<{
  expanded: boolean;
}>`
  display: flex;
  color: ${p => p.theme.colors.wallet};
  align-items: center;
  justify-content: center;
  border-top: 1px solid ${p => p.theme.colors.neutral.c40};
  height: 40px;
  cursor: pointer;

  &:hover ${Text} {
    text-decoration: underline;
  }

  > :nth-child(2) {
    margin-left: 8px;
    transform: rotate(${p => (p.expanded ? "180deg" : "0deg")});
  }
`;

export default ValidatorField;
