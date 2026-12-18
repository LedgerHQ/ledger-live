import { accountsSlice } from "@domain/entity-account";
import {
  useVerifyAddressExecutorViewModel as useVerifyAddressExecutorWithPorts,
  type UseVerifyAddressExecutorViewModelParams,
} from "@features/flow-receive";
import { readTokenById } from "@features/platform-currencies";
import {
  resolveReceiveDeviceAccount,
  toReceiveVerifyInitializationParams,
  toReceiveVerifyAddressOptions,
} from "@ledgerhq/live-common/account/receiveVerifyAddress";
import getAddress from "@ledgerhq/live-common/hw/getAddress/index";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import { accountSelector } from "~/reducers/accounts";
import type { State } from "~/reducers/types";
import { useStore } from "~/context/hooks";
import { VerifyAddressIntentComponentLWM } from "./VerifyAddressIntentComponentLWM";

const { selectAccountEntry } = accountsSlice.getSelectors((state: State) => state.accountEntries);

export function useVerifyAddressExecutorViewModel(params: UseVerifyAddressExecutorViewModelParams) {
  const store = useStore();

  return useVerifyAddressExecutorWithPorts(params, {
    getAccount: accountUUID => {
      const state = store.getState();
      return resolveReceiveDeviceAccount(selectAccountEntry(state, accountUUID), accountId =>
        accountSelector(state, { accountId }),
      );
    },
    findToken: assetId => readTokenById(store.dispatch, assetId),
    getAddressOptions: (account, verification) =>
      toReceiveVerifyAddressOptions(account, verification),
    getAddress: ({ dmk, sessionId }, options) =>
      getAddress(new DmkCompatTransport(dmk, sessionId), options),
    buildInitializationInput: ({ account, tokenCurrency, verification }) =>
      buildDeviceInitializationInput(
        toReceiveVerifyInitializationParams(account, verification, tokenCurrency),
      ),
    intentComponent: VerifyAddressIntentComponentLWM,
  });
}
