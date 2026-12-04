import React from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import { selectAccountStatus } from "@domain/entity-account-status";
import { useAccountData } from "@features/platform-account-data";
import type { CoinUIAccountProps } from "@features/platform-coin-ui";
import { useSelector } from "LLD/hooks/redux";
import Alert from "~/renderer/components/Alert";
import { urls } from "~/config/urls";
import { fromCoinUI } from "../coinUI/coinUIGlue";

const AlertBoxContainer = styled.div`
  margin-top: 20px;
`;

const StepReceiveFunds = ({ accountUUID }: CoinUIAccountProps) => {
  useAccountData("accountStatus", accountUUID);
  const isNewAddress = useSelector(
    state => selectAccountStatus(state, accountUUID)?.used === false,
  );

  return isNewAddress ? (
    <AlertBoxContainer>
      <Alert type="warning" learnMoreUrl={urls.errors.TronSendTrc20ToNewAccountForbidden}>
        <Trans i18nKey="tron.receive.newAddressTRC20" />
      </Alert>
    </AlertBoxContainer>
  ) : null;
};

export default fromCoinUI(StepReceiveFunds);
