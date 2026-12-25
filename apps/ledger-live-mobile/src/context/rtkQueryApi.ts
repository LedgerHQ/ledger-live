import Config from "react-native-config";
import type { Middleware, Reducer, Tuple } from "@reduxjs/toolkit";
import { marketApi } from "@ledgerhq/live-common/market/state-manager/api";
import { aleoApi } from "@ledgerhq/live-common/families/aleo/state-manager/api";
import { hederaApi } from "@ledgerhq/live-common/families/hedera/state-manager/api";
import { xrpApi } from "@ledgerhq/live-common/families/xrp/state-manager/api";
import {
  calService,
  cardService,
  coinMarketCapService,
  cvsService,
  dadaService,
  defineApiServices,
  earnService,
  lwIconsService,
  pushDevicesService,
  type ApiServicesState,
} from "@shared/api-services";
import { swapService } from "@domain/api-swap";
import { getEnv } from "@shared/env";
import { LW_ICONS_CDN_URL } from "@features/platform-avatar";
import {
  isCardSessionCurrent,
  isCardUsEnv,
  readCardSession,
  refreshCardSession,
} from "@features/platform-card";
import { getEarnApiBaseUrl } from "~/config/earnService";

/** Matches the `SWAP_API_BASE` default in `shared/env`, kept here at the point of use. */
const SWAP_API_BASE_DEFAULT = "https://swap.ledger.com/v5";

// Add new RTK Query API here. Each service entry owns one backend and comes from
// `@shared/api-services`, except `swapService` from `@domain/api-swap`. The endpoints are injected by
// the `@domain/api-*` use-case package that owns them, which the view-models import directly.
export const apiServices = defineApiServices([
  calService(() => ({ calServiceUrl: getEnv("CAL_SERVICE_URL") })),
  cardService(() => ({
    // Read on every request, so the debug settings can change them without a restart.
    getCardApiBaseUrl: () => getEnv("CARD_BAANX_API_URL"),
    getCardBaanxClientKey: () => getEnv("CARD_BAANX_CLIENT_KEY"),
    isCardUsEnv: () => isCardUsEnv(getEnv("CARD_BAANX_US_APP_ID")),
    readCardSession,
    isCardSessionCurrent,
    refreshCardSession,
  })),
  coinMarketCapService(() => ({ coinMarketCapApiUrl: getEnv("CMC_API_URL") })),
  cvsService(() => ({ getCountervaluesServiceUrl: () => getEnv("LEDGER_COUNTERVALUES_API") })),
  dadaService(),
  earnService(() => ({ earnApiBaseUrl: getEarnApiBaseUrl() })),
  lwIconsService(() => ({ lwIconsCdnUrl: LW_ICONS_CDN_URL })),
  pushDevicesService(() => ({ pushDevicesServiceUrl: getEnv("PUSH_DEVICES_SERVICE_URL") })),
  swapService(() => ({
    // `Config`, not `getEnv`: the `@shared/env` copy only lands after
    // `experimental.ts` awaits the stored envs, long after this read.
    getSwapApiBaseUrl: () => Config.SWAP_API_BASE || SWAP_API_BASE_DEFAULT,
  })),
]);

const APIs = {
  [aleoApi.reducerPath]: aleoApi,
  [hederaApi.reducerPath]: hederaApi,
  [marketApi.reducerPath]: marketApi,
  [xrpApi.reducerPath]: xrpApi,
};

/*
 * Infer redux state type, initial state, reducers, and middlewares from the RTK APIs:
 */

const llmRTKApi = Object.values(APIs);

type RTKApi = { reducer: Reducer; middleware: Middleware };
type ExtractAPIState<APIs> = {
  [K in keyof APIs]: APIs[K] extends RTKApi ? ReturnType<APIs[K]["reducer"]> : never;
};
type ExtractAPIReducers<T> = {
  [K in keyof T]: T[K] extends RTKApi ? T[K]["reducer"] : never;
};

export type LLMRTKApiState = ExtractAPIState<typeof APIs> & ApiServicesState<typeof apiServices>;

export const llmRTKApiReducers = {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  ...(Object.fromEntries(
    llmRTKApi.map(api => [api.reducerPath, api.reducer]),
  ) as ExtractAPIReducers<typeof APIs>),
  ...apiServices.reducers,
};

// eslint-disable-next-line @typescript-eslint/consistent-type-assertions
export const llmRtkApiInitialStates = Object.fromEntries(
  Object.entries<Reducer>(llmRTKApiReducers).map(([reducerPath, reducer]) => [
    reducerPath,
    reducer(undefined, { type: "INIT" }),
  ]),
) as LLMRTKApiState;

export function applyLlmRTKApiMiddlewares<M extends Middleware[]>(middleware: Tuple<M>) {
  const apiMiddlewares: Middleware[] = [
    ...llmRTKApi.map(api => api.middleware),
    ...apiServices.middlewares,
  ];
  return middleware.concat(apiMiddlewares);
}
