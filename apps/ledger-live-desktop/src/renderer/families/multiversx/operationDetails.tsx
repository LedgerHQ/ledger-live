/* eslint-disable consistent-return */

import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import {
  MULTIVERSX_EXPLORER_URL,
  MULTIVERSX_LEDGER_VALIDATOR_ADDRESS,
} from "@ledgerhq/live-common/families/multiversx/constants";
import { denominate } from "@ledgerhq/live-common/families/multiversx/helpers";
import { useMultiversXProviders } from "@ledgerhq/live-common/families/multiversx/react";
import {
  MultiversXProvider,
  MultiversXOperation,
} from "@ledgerhq/live-common/families/multiversx/types";
import { Account, AccountLike, Operation } from "@ledgerhq/types-live";
import React, { Fragment } from "react";
import { Trans } from "react-i18next";
import { useSelector } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import Box from "~/renderer/components/Box/Box";
import CounterValue from "~/renderer/components/CounterValue";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import FormattedVal from "~/renderer/components/FormattedVal";
import Text from "~/renderer/components/Text";
import {
  Address,
  OpDetailsData,
  OpDetailsSection,
  OpDetailsTitle,
  OpDetailsVoteData,
} from "~/renderer/drawers/OperationDetails/styledComponents";
import { openURL } from "~/renderer/linking";
import { localeSelector } from "~/renderer/reducers/settings";
import { AmountCellExtraProps, OperationDetailsExtraProps } from "../types";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { Divider } from "@ledgerhq/react-ui/index";

const getURLFeesInfo = ({ op }: { op: Operation; currencyId: string }): string | undefined => {
  if (op.fee.gt(200000)) {
    return urls.multiversxStaking;
  }
};
const getURLWhatIsThis = ({ op }: { op: Operation; currencyId: string }): string | undefined => {
  if (op.type !== "IN" && op.type !== "OUT") {
    return urls.multiversxStaking;
  }
};

const redirectAddress = (address: string) => () => {
  openURL(
    address === MULTIVERSX_LEDGER_VALIDATOR_ADDRESS
      ? urls.ledgerValidator
      : `${MULTIVERSX_EXPLORER_URL}/providers/${address}`,
  );
};

type OperationDetailsDelegationProps = {
  account: Account;
  isTransactionField?: boolean;
  operation: MultiversXOperation;
};
const OperationDetailsDelegation = (props: OperationDetailsDelegationProps) => {
  const { isTransactionField, account, operation } = props;
  const validators = useMultiversXProviders(account.currency.id);
  const contract = operation.extra.contract ?? operation.contract;
  const formattedValidator: MultiversXProvider | undefined = validators.find(
    v => v.contract === contract,
  );

  const unit = useAccountUnit(account);
  return (
    <OpDetailsSection>
      {!isTransactionField && (
        <OpDetailsTitle>
          <Trans i18nKey={"operationDetails.extra.validators"} />
        </OpDetailsTitle>
      )}

      {contract ? (
        <OpDetailsData key={contract}>
          <OpDetailsVoteData>
            <Box>
              <Text>
                <Trans
                  i18nKey="operationDetails.extra.votesAddress"
                  values={{
                    votes: `${denominate({
                      input: operation.extra.amount?.toString() ?? "",
                      decimals: 4,
                    })} ${unit.code}`,
                    name: formattedValidator?.identity.name || contract,
                  }}
                >
                  <Text ff="Inter|SemiBold">{""}</Text>
                  {""}
                  <Text ff="Inter|SemiBold">{""}</Text>
                </Trans>
              </Text>
            </Box>

            <Address onClick={redirectAddress(contract)}>{contract}</Address>
          </OpDetailsVoteData>
        </OpDetailsData>
      ) : null}
    </OpDetailsSection>
  );
};

const mainCurrencyOf = (account: AccountLike) =>
  account.type === "Account"
    ? account.currency
    : getCryptoCurrencyById(account.token.parentCurrencyId);

const OperationDetailsExtra = (props: OperationDetailsExtraProps<Account, MultiversXOperation>) => {
  const { type, account, operation } = props;
  const unit = useAccountUnit(account);
  const discreet = useDiscreetMode();
  const locale = useSelector(localeSelector);
  const validators = useMultiversXProviders(mainCurrencyOf(account).id);
  const contract = operation.extra.contract ?? operation.contract;
  const formatConfig = {
    disableRounding: true,
    alwaysShowSign: false,
    showCode: true,
    discreet,
    locale,
  };
  let ret = null;
  switch (type) {
    case "DELEGATE": {
      return <OperationDetailsDelegation account={account} operation={operation} />;
    }
    case "UNDELEGATE": {
      const formattedValidator = validators.find(v => v.contract === contract);
      const formattedAmount = !operation.extra.amount
        ? ""
        : formatCurrencyUnit(unit, operation.extra.amount, formatConfig);
      ret = (
        <Fragment>
          <OpDetailsSection>
            <OpDetailsTitle>
              <Trans i18nKey="operationDetails.extra.undelegatedFrom" />
            </OpDetailsTitle>

            {contract ? (
              <OpDetailsData>
                <Address onClick={redirectAddress(contract)}>
                  {formattedValidator
                    ? formattedValidator.identity.name || formattedValidator.contract
                    : contract}
                </Address>
              </OpDetailsData>
            ) : null}
          </OpDetailsSection>

          <Divider />

          <OpDetailsSection>
            <OpDetailsTitle>
              <Trans i18nKey="operationDetails.extra.undelegatedAmount" />
            </OpDetailsTitle>

            <OpDetailsData>{formattedAmount}</OpDetailsData>
          </OpDetailsSection>
        </Fragment>
      );
      break;
    }
    case "WITHDRAW_UNBONDED": {
      const formattedValidator = validators.find(v => v.contract === contract);
      const formattedAmount = !operation.extra.amount
        ? ""
        : formatCurrencyUnit(unit, operation.extra.amount, formatConfig);
      ret = (
        <Fragment>
          <OpDetailsSection>
            <OpDetailsTitle>
              <Trans i18nKey="operationDetails.extra.withdrawnFrom" />
            </OpDetailsTitle>

            {contract ? (
              <OpDetailsData>
                <Address onClick={redirectAddress(contract)}>
                  {formattedValidator
                    ? formattedValidator.identity.name || formattedValidator.contract
                    : contract}
                </Address>
              </OpDetailsData>
            ) : null}
          </OpDetailsSection>

          <Divider />

          <OpDetailsSection>
            <OpDetailsTitle>
              <Trans i18nKey="operationDetails.extra.withdrawnAmount" />
            </OpDetailsTitle>

            <OpDetailsData>{formattedAmount}</OpDetailsData>
          </OpDetailsSection>
        </Fragment>
      );
      break;
    }
    case "REWARD": {
      const formattedValidator = validators.find(v => v.contract === contract);
      ret = (
        <Fragment>
          <OpDetailsSection>
            <OpDetailsTitle>
              <Trans i18nKey="operationDetails.extra.rewardFrom" />
            </OpDetailsTitle>

            {contract ? (
              <OpDetailsData>
                <Address onClick={redirectAddress(contract)}>
                  {formattedValidator
                    ? formattedValidator.identity.name || formattedValidator.contract
                    : contract}
                </Address>
              </OpDetailsData>
            ) : null}
          </OpDetailsSection>
        </Fragment>
      );
      break;
    }
    default:
      break;
  }
  return ret;
};

const UndelegateAmountCell = ({
  operation,
  currency,
  unit,
}: AmountCellExtraProps<MultiversXOperation>) => {
  return !operation.extra.amount || operation.extra.amount?.isZero() ? null : (
    <Fragment>
      <FormattedVal
        val={operation.extra.amount}
        unit={unit}
        showCode={true}
        fontSize={4}
        color="neutral.c80"
      />

      <CounterValue
        color="neutral.c70"
        fontSize={3}
        date={operation.date}
        currency={currency}
        value={operation.extra.amount}
      />
    </Fragment>
  );
};
const amountCellExtra = {
  UNDELEGATE: UndelegateAmountCell,
};
export { OperationDetailsDelegation };
export default {
  getURLFeesInfo,
  getURLWhatIsThis,
  OperationDetailsExtra,
  amountCellExtra,
};
