import { StakePool } from "@ledgerhq/live-common/families/cardano/staking";
import React from "react";
import { IconContainer } from "~/renderer/components/Delegation/ValidatorRow";
import LedgerLiveLogo from "~/renderer/components/LedgerLiveLogo";
import Logo from "~/renderer/icons/Logo";
import FirstLetterIcon from "~/renderer/components/FirstLetterIcon";

type Props = { validator: StakePool; ledgerPoolIds: readonly string[] };

const CardanoLedgerPoolIcon = ({ validator, ledgerPoolIds }: Props) => {
  return (
    <IconContainer isSR>
      {validator && ledgerPoolIds.includes(validator.poolId) ? (
        <LedgerLiveLogo width={24} height={24} icon={<Logo size={15} />} />
      ) : (
        <FirstLetterIcon label={validator.name || validator.ticker || validator.poolId} />
      )}
    </IconContainer>
  );
};

export default CardanoLedgerPoolIcon;
