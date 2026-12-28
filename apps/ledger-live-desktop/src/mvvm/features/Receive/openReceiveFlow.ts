import { selectFeature } from "@shared/feature-flags";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  resolveReceiveRoute,
  showsReceiveOptions,
  findReceiveAccountEntry,
  type ReceiveTarget,
} from "@features/flow-receive";
import { openReceiveAddressDialog } from "@features/flow-receive/state";
import type { ThunkResult } from "~/renderer/actions/types";
import { importLLDCoinFamily } from "~/renderer/families";
import { onboardingReceiveFlowSelector } from "~/renderer/reducers/onboarding";
import {
  pickReceiveAccount,
  openReceiveModalForTarget,
  type ReceiveChoice,
  type ReceiveEntry,
} from "~/renderer/modals/Receive/entry";

type AccountSelection =
  | ReceiveTarget
  | Readonly<{ accountId: string; assetId: ReceiveTarget["assetId"] }>;

export type OpenReceiveFlowData = Readonly<{
  target?: AccountSelection;
  fallbackTarget?: AccountSelection;
  currencyIds?: readonly string[];
  sourcePage?: string;
  shouldUseReceiveOptions?: boolean;
  receiveTokenMode?: boolean;
}>;

export const openReceiveFlow =
  (data: OpenReceiveFlowData = {}): ThunkResult<Promise<void>> =>
  (dispatch, getState, extra) =>
    routeReceive(data, {
      openLegacy: (choice, options) => openReceiveModalForTarget(data, getState(), choice, options),
    })(dispatch, getState, extra);

export const routeReceive =
  (data: OpenReceiveFlowData, { selected, openLegacy }: ReceiveEntry): ThunkResult<Promise<void>> =>
  async (dispatch, getState) => {
    const { target } = data;
    const targetAccountId =
      target && ("accountUUID" in target ? target.accountUUID : target.accountId);
    const state = getState();
    const flag = selectFeature(state, "newReceiveFlow");
    if (!flag?.enabled || onboardingReceiveFlowSelector(state)) {
      dispatch(openLegacy());
      return;
    }
    if (
      showsReceiveOptions({
        noah: selectFeature(state, "noah"),
        shouldUseReceiveOptions: data.shouldUseReceiveOptions,
        accountAssetId: target?.assetId ?? selected?.assetId,
        pageAssetIds: data.currencyIds,
      })
    ) {
      dispatch(openLegacy(undefined, { withReceiveOptions: true }));
      return;
    }

    const openForAccount = async (choice?: ReceiveChoice, fromPicker = false) => {
      const accounts = getState().accountEntries;
      const id = choice?.accountId ?? targetAccountId;
      const entry = id && findReceiveAccountEntry(accounts, id);
      const network = entry && findCryptoCurrencyById(entry.descriptor.network);
      const assetId = choice?.assetId ?? target?.assetId;
      if (network && entry && assetId) {
        try {
          const coinFamily = await importLLDCoinFamily(network.family);
          const resolved = resolveReceiveRoute({
            flag,
            accountUUID: entry.accountUUID,
            asset: {
              id: assetId,
              type: assetId === network.id ? "CryptoCurrency" : "TokenCurrency",
            },
            currencyId: network.id,
            familyConfig: coinFamily.receiveAddressConfig,
            featureFlags: getState().featureFlags.resolved,
          });
          if (resolved) {
            dispatch(openReceiveAddressDialog({ ...resolved, source: data.sourcePage }));
            return;
          }
        } catch {
          dispatch(openLegacy(choice, { fromPicker }));
          return;
        }
      }
      dispatch(openLegacy(choice, { fromPicker }));
    };

    const selectedId = selected?.accountId ?? targetAccountId;
    const tokenNetworkId =
      data.receiveTokenMode && selectedId
        ? (findReceiveAccountEntry(state.accountEntries, selectedId)?.descriptor.network ??
          selected?.networkId ??
          (target && findCryptoCurrencyById(target.assetId)?.id))
        : undefined;
    if ((target || selected) && !tokenNetworkId) {
      await openForAccount(selected);
      return;
    }

    pickReceiveAccount(
      {
        currencies: data.currencyIds ? [...data.currencyIds] : [],
        areCurrenciesFiltered: Boolean(data.currencyIds?.length),
        networkIds: tokenNetworkId ? [tokenNetworkId] : undefined,
        flow: ModularDrawerLocation.RECEIVE_FLOW,
        source: data.sourcePage,
      },
      choice => void openForAccount(choice, true),
      dispatch,
    );
  };
