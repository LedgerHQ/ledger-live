import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import React, { useEffect } from "react";
import { useSelector } from "LLD/hooks/redux";
import { useOnDemandCurrencyCountervalues } from "~/renderer/hooks/useOnDemandCountervalues";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import { prepareCurrency } from "~/renderer/bridge/cache";
import DeviceAction from "~/renderer/components/DeviceAction";
import useConnectAppAction from "~/renderer/hooks/useConnectAppAction";
import { counterValueCurrencySelector } from "~/renderer/reducers/settings";
import { TrackAddAccountScreen } from "../../analytics/TrackAddAccountScreen";
import { ADD_ACCOUNT_FLOW_NAME, ADD_ACCOUNT_PAGE_NAME } from "../../analytics/addAccount.types";
import { modularDialogSourceSelector } from "~/renderer/reducers/modularDialog";

interface Props {
  analyticsPropertyFlow?: string;
  currency: CryptoCurrency;
  onConnect: (_: AppResult) => void;
  onError?: (error: Error) => void;
}

export const ConnectYourDevice = ({
  currency,
  onConnect,
  onError,
  analyticsPropertyFlow,
}: Readonly<Props>) => {
  const source = useSelector(modularDialogSourceSelector);
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  useOnDemandCurrencyCountervalues(currency, counterValueCurrency);

  useEffect(() => {
    prepareCurrency(currency);
  }, [currency]);

  const action = useConnectAppAction();
  return (
    <>
      <TrackAddAccountScreen
        page={ADD_ACCOUNT_PAGE_NAME.DEVICE_CONNECTION}
        source={source}
        flow={ADD_ACCOUNT_FLOW_NAME}
      />
      <DeviceAction
        action={action}
        request={{ currency }}
        onResult={onConnect}
        onError={onError}
        analyticsPropertyFlow={analyticsPropertyFlow}
        location={HOOKS_TRACKING_LOCATIONS.addAccountModal}
      />
    </>
  );
};

export default React.memo(ConnectYourDevice);
