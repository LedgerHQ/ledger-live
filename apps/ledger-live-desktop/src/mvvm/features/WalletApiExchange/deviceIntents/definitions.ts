import { defer, of } from "rxjs";
import { DeviceModelId } from "@ledgerhq/types-devices";
import {
  completeExchangeIntentDefinition,
  showExchangeErrorIntentDefinition,
  startExchangeIntentDefinition,
  type CompleteExchangeIntentPlatformDefinition,
  type ShowExchangeErrorIntentPlatformDefinition,
  type StartExchangeIntentPlatformDefinition,
} from "@ledgerhq/live-common/exchange/intents/index";
import { toLegacyDevice } from "@ledgerhq/live-common/exchange/intents/shared";
import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import { checkNanoSSwap, IncompatibleExchangeDeviceError } from "../errors/incompatibleDevice";
import { CompleteExchange, ShowExchangeError, StartExchange } from "./renderers";

export { ExchangeErrorContent } from "./ExchangeErrorContent";

export type ExchangeExtraProps = { request?: SwapUiRequest };

export const startExchangeIntentLWDDefinition: StartExchangeIntentPlatformDefinition<ExchangeExtraProps> =
  {
    ...startExchangeIntentDefinition,
    job: params =>
      defer(() => {
        const device = toLegacyDevice(params.deviceConnectionResult);
        const incompatibility =
          device.modelId === DeviceModelId.nanoS && checkNanoSSwap(params.input);
        if (!incompatibility) return startExchangeIntentDefinition.job(params);

        const error = new IncompatibleExchangeDeviceError(incompatibility);
        params.onResult({ status: "failed", device, error });
        return of({ type: "error" as const, error });
      }),
    component: StartExchange,
  };

export const completeExchangeIntentLWDDefinition: CompleteExchangeIntentPlatformDefinition<ExchangeExtraProps> =
  {
    ...completeExchangeIntentDefinition,
    component: CompleteExchange,
  };

export const showExchangeErrorIntentLWDDefinition: ShowExchangeErrorIntentPlatformDefinition<ExchangeExtraProps> =
  {
    ...showExchangeErrorIntentDefinition,
    component: ShowExchangeError,
  };
