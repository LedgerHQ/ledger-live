import { SuiValidator } from "@ledgerhq/live-common/families/sui/types";
import React, { useMemo } from "react";
import { getSuiLedgerValidator } from "@ledgerhq/live-common/families/sui/logic";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { IconContainer } from "~/renderer/components/Delegation/ValidatorRow";
import LedgerLiveLogo from "~/renderer/components/LedgerLiveLogo";
import Logo from "~/renderer/icons/Logo";
import FirstLetterIcon from "~/renderer/components/FirstLetterIcon";
import { Icon } from "~/renderer/components/ProviderIcon/styles";

const LedgerValidatorIcon = ({
  currency,
  validator,
  validatorId,
}: {
  currency: CryptoCurrency;
  validator?: SuiValidator | null;
  validatorId?: string;
}) => {
  const address = validator?.suiAddress || validatorId;
  const ledgerValidator = useMemo(() => getSuiLedgerValidator(currency), [currency]);

  const iconComponent =
    address === ledgerValidator ? (
      <LedgerLiveLogo width={24} height={24} icon={<Logo size={15} />} />
    ) : validator?.imageUrl ? (
      <Icon src={validator.imageUrl} size="XS" loading="lazy" />
    ) : (
      <FirstLetterIcon label={address?.[2]} />
    );

  return <IconContainer isSR>{iconComponent}</IconContainer>;
};
export default LedgerValidatorIcon;
