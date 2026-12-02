import type { NavigatorScreenParams } from "@react-navigation/native";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { decodeTokenAccountIdSync } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import { selectFeature } from "@shared/feature-flags";
import type { Account } from "@ledgerhq/types-live";
import {
  findReceiveAccountEntry,
  resolveReceiveRoute,
  type GetReceiveFamilyConfig,
} from "@features/flow-receive";
import { NavigatorName, ScreenName } from "~/const";
import receiveAddressConfigs from "~/generated/ReceiveAddressConfig";
import type { ReceiveFundsStackParamList } from "~/components/RootNavigator/types/ReceiveFundsNavigator";
import type { ReceiveNavigatorParamList } from "~/components/RootNavigator/types/ReceiveNavigator";
import { accountSelector } from "~/reducers/accounts";
import type { State } from "~/reducers/types";

// Each family's config reads its own account type; the routing gives it the account of its family.
const familyConfigs = receiveAddressConfigs as Partial<
  Record<string, GetReceiveFamilyConfig<Account>>
>;

export type ReceiveConfirmationParams = ReceiveFundsStackParamList[ScreenName.ReceiveConfirmation];
export type ReceiveRouteParams = ReceiveConfirmationParams & Readonly<{ source?: string }>;
/** The navigator to open and its params, for `navigation.navigate(...route)`. */
export type ReceiveRoute =
  | [NavigatorName.ReceiveFunds, NavigatorScreenParams<ReceiveFundsStackParamList>]
  | [NavigatorName.Receive, NavigatorScreenParams<ReceiveNavigatorParamList>];

/**
 * Single routing rule of the receive flow on mobile: every entry point builds the
 * `ReceiveConfirmation` params and navigates to the route returned here.
 * - `newReceiveFlow` on, account known to the account model and family supported: the `Receive`
 *   navigator on the account and the asset to receive;
 * - otherwise, or when the entry asks to create the token account: `ReceiveFunds` >
 *   `ReceiveConfirmation`, unchanged.
 */
export function getReceiveRoute(
  { source, ...params }: ReceiveRouteParams,
  state: State,
): ReceiveRoute {
  const legacy: ReceiveRoute = [
    NavigatorName.ReceiveFunds,
    { screen: ScreenName.ReceiveConfirmation, params },
  ];
  const flag = selectFeature(state, "newReceiveFlow");
  // The legacy screen adds the token account it is asked to create; the new flow stores none yet.
  if (!flag?.enabled || params.createTokenAccount) return legacy;

  let selection;
  try {
    selection = decodeTokenAccountIdSync(params.accountId);
  } catch {
    return legacy;
  }
  const entry = findReceiveAccountEntry(
    state.accountEntries,
    params.parentId ?? selection.accountId,
  );
  const network = entry && findCryptoCurrencyById(entry.descriptor.network);
  if (!entry || !network) return legacy;

  const familyConfig = familyConfigs[network.family];
  const selectedCurrency =
    params.currency?.type === "CryptoCurrency" || params.currency?.type === "TokenCurrency"
      ? params.currency
      : undefined;
  const needsStoredToken =
    !selectedCurrency && selection.tokenId && !selection.tokenId.includes("/");
  const storedAccount =
    (familyConfig || needsStoredToken) && entry.legacyId
      ? accountSelector(state, { accountId: entry.legacyId })
      : undefined;
  const tokenId = needsStoredToken
    ? storedAccount?.subAccounts?.find(token => token.id === params.accountId)?.token.id
    : selection.tokenId;
  if (needsStoredToken && !tokenId) return legacy;
  const asset =
    selectedCurrency ??
    (tokenId
      ? { type: "TokenCurrency" as const, id: CryptoOrTokenCurrencyIdSchema.parse(tokenId) }
      : network);
  const target = resolveReceiveRoute({
    flag,
    accountUUID: entry.accountUUID,
    asset,
    currencyId: network.id,
    familyConfig,
    featureFlags: state.featureFlags.resolved,
    legacyAccount: storedAccount,
  });
  if (!target) return legacy;

  return [
    NavigatorName.Receive,
    {
      screen: ScreenName.ReceiveAddress,
      params: { ...target, source },
    },
  ];
}
