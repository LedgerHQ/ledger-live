import {
  useVerifyAddressExecutorViewModel as useVerifyAddressExecutorWithPorts,
  type UseVerifyAddressExecutorViewModelParams,
} from "@features/flow-receive";
import { readTokenById } from "@features/platform-currencies";
import {
  selectReceiveDeviceAccount,
  toReceiveVerifyInitializationParams,
  toReceiveVerifyAddressOptions,
} from "@ledgerhq/live-common/account/receiveVerifyAddress";
import getAddress from "@ledgerhq/live-common/hw/getAddress/index";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { buildDeviceInitializationInput } from "LLD/components/DeviceIntentExecutor";
import { useStore } from "LLD/hooks/redux";
import { VerifyAddressIntentComponentLWD } from "./VerifyAddressIntentComponentLWD";

export function useVerifyAddressExecutorViewModel(params: UseVerifyAddressExecutorViewModelParams) {
  const store = useStore();

  return useVerifyAddressExecutorWithPorts(params, {
    getAccount: accountUUID => selectReceiveDeviceAccount(store.getState(), accountUUID),
    findToken: assetId => readTokenById(store.dispatch, assetId),
    getAddressOptions: (account, verification) =>
      toReceiveVerifyAddressOptions(account, verification),
    getAddress: ({ dmk, sessionId }, options) =>
      getAddress(new DmkCompatTransport(dmk, sessionId), options),
    buildInitializationInput: async ({ account, tokenCurrency, verification }) =>
      buildDeviceInitializationInput(
        await toReceiveVerifyInitializationParams(account, verification, tokenCurrency),
      ),
    intentComponent: VerifyAddressIntentComponentLWD,
  });
}
