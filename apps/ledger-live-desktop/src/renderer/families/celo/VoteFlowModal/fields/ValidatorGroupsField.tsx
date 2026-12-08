import invariant from "invariant";
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Trans } from "react-i18next";
import Box from "~/renderer/components/Box";
import ScrollLoadingList from "~/renderer/components/ScrollLoadingList";
import ValidatorSearchInput, {
  NoResultPlaceholder,
} from "~/renderer/components/Delegation/ValidatorSearchInput";
import Text from "~/renderer/components/Text";
import IconAngleDown from "~/renderer/icons/AngleDown";
import ValidatorGroupRow from "../components/ValidatorGroupRow";
import * as S from "./ValidatorGroupsField.styles";
import { useValidatorGroups } from "@ledgerhq/live-common/families/celo/react";
import { getCeloLedgerValidator } from "@ledgerhq/live-common/families/celo/logic";
import {
  CeloValidatorGroup,
  CeloAccount,
  TransactionStatus,
} from "@ledgerhq/live-common/families/celo/types";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
type Props = {
  account: CeloAccount;
  status: TransactionStatus;
  chosenValidatorGroupAddress: string | undefined | null;
  onChangeValidatorGroup: (v: Pick<CeloValidatorGroup, "address">) => void;
};
const ValidatorGroupsField = ({
  account,
  onChangeValidatorGroup,
  chosenValidatorGroupAddress,
  status,
}: Props) => {
  invariant(account && account.celoResources, "celo account and resources required");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(true);
  const unit = useAccountUnit(account);
  const validatorGroups = useValidatorGroups(search);
  const ledgerValidator = useMemo(
    () => getCeloLedgerValidator(account.currency),
    [account.currency],
  );
  const onSearch = useCallback(
    (evt: React.ChangeEvent<HTMLInputElement>) => setSearch(evt.target.value),
    [setSearch],
  );
  const chosenValidatorGroup = useMemo(() => {
    if (chosenValidatorGroupAddress !== null) {
      return validatorGroups.find(v => v.address === chosenValidatorGroupAddress);
    }
  }, [validatorGroups, chosenValidatorGroupAddress]);
  const containerRef = useRef<HTMLDivElement>(undefined);

  /** auto focus first input on mount */
  useEffect(() => {
    containerRef.current?.querySelector("input")?.focus();
  }, []);
  if (!status) return null;
  const renderItem = (validatorGroup: CeloValidatorGroup) => {
    return (
      <ValidatorGroupRow
        currency={account.currency}
        active={chosenValidatorGroupAddress === validatorGroup.address}
        showStake={true}
        onClick={onChangeValidatorGroup}
        key={validatorGroup.address}
        validatorGroup={validatorGroup}
        unit={unit}
        ledgerValidator={ledgerValidator}
      ></ValidatorGroupRow>
    );
  };
  return (
    <>
      {showAll && <ValidatorSearchInput noMargin={true} search={search} onSearch={onSearch} />}
      <S.ValidatorsFieldContainer>
        <Box p={1} data-testid="validator-list">
          <ScrollLoadingList
            data={showAll ? validatorGroups : [chosenValidatorGroup ?? validatorGroups[0]]}
            style={{
              flex: showAll ? "1 0 240px" : "1 0 56px",
              marginBottom: 0,
              paddingLeft: 0,
            }}
            renderItem={renderItem}
            noResultPlaceholder={
              validatorGroups.length <= 0 &&
              search.length > 0 && <NoResultPlaceholder search={search} />
            }
          />
        </Box>
        <S.SeeAllButton expanded={showAll} onClick={() => setShowAll(shown => !shown)}>
          <Text color="wallet" ff="Inter|SemiBold" fontSize={4}>
            <Trans i18nKey={showAll ? "distribution.showLess" : "distribution.showAll"} />
          </Text>
          <IconAngleDown size={16} />
        </S.SeeAllButton>
      </S.ValidatorsFieldContainer>
    </>
  );
};
export default ValidatorGroupsField;
