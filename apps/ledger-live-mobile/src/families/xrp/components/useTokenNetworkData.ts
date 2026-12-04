import BigNumber from "bignumber.js";
import type { TokenCurrency } from "@domain/entity-currency-token";
import {
  useGetIssuerFeeQuery,
  useGetNetworkReservesQuery,
} from "@ledgerhq/live-common/families/xrp/state-manager/api";
import { formatIssuerFee } from "@ledgerhq/live-common/families/xrp/tokens";
import { useLocale } from "~/context/Locale";

export function useIssuerFee(token: TokenCurrency) {
  const { locale } = useLocale();
  const issuerFee = useGetIssuerFeeQuery(token, { refetchOnReconnect: true });

  return {
    value: typeof issuerFee.data === "string" ? formatIssuerFee(issuerFee.data, locale) : undefined,
    isError: issuerFee.isError,
  };
}

export function useOwnerReserve(currencyId: string) {
  const reserves = useGetNetworkReservesQuery(currencyId, { refetchOnReconnect: true });

  return {
    value: reserves.data ? new BigNumber(reserves.data.increment) : undefined,
    isError: reserves.isError,
  };
}
