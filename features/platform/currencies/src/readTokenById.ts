import { cryptoAssetsApi } from "@domain/api-currency-token";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";

export function readTokenById(
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
  id: string,
): Promise<TokenCurrency | undefined> {
  return dispatch(
    cryptoAssetsApi.endpoints.findTokenById.initiate({ id }, { subscribe: false }),
  ).unwrap();
}
