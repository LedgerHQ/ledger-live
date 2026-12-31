import { ExchangeType } from "@ledgerhq/live-common/wallet-api/Exchange/server";
import { createExchangeHandlers } from "LLD/features/WalletApiExchange/exchangeHandlers";
import { useDeviceIntentExchangeEnabled } from "LLD/features/WalletApiExchange/hooks/useDeviceIntentExchangeEnabled";
import trackingWrapper from "@ledgerhq/live-common/wallet-api/Exchange/tracking";
import {
  WalletAPICustomHandlers,
  AccountIdFormatsResponse,
} from "@ledgerhq/live-common/wallet-api/types";
import { Account, AccountLike, Operation, AnyAccountId } from "@ledgerhq/types-live";
import type { Dispatch } from "redux";
import React, { useCallback, useMemo } from "react";
import { useDispatch, useSelector, useStore } from "LLD/hooks/redux";
import { useStakeDepositEstimateHandlers } from "LLD/hooks/useStakeDepositEstimateHandlers";
import { closePlatformAppDrawer, openExchangeDrawer } from "~/renderer/actions/UI";
import { platformAppDrawerStateSelector } from "~/renderer/reducers/UI";
import { getTrackingRouteLiveAppSource } from "../Web3AppWebview/analytics";
import { track } from "@shared/analytics";
import { context } from "~/renderer/drawers/Provider";
import WebviewErrorDrawer from "~/renderer/screens/exchange/Swap2/Form/WebviewErrorDrawer";
import { WebviewProps } from "../Web3AppWebview/types";
import { getAccountIdFromWalletAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { openModal } from "~/renderer/actions/modals";
import {
  getParentAccount,
  isAccount,
  isTokenAccount,
  makeEmptyTokenAccount,
} from "@ledgerhq/ledger-wallet-framework/account/helpers";
import {
  decodeTokenAccountIdSync,
  decodeTokenAccountId,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import logger from "~/renderer/logger";
import { useSyncAccountsById } from "~/renderer/hooks/useSyncAccountsById";
import { useStake } from "LLD/hooks/useStake";
import { StakeFlowProps } from "~/renderer/screens/stake";
import { useNavigate } from "react-router";
import { walletSelector } from "~/renderer/reducers/wallet";
import {
  counterValueCurrencySelector,
  lastSeenDeviceSelector,
  localeSelector,
} from "~/renderer/reducers/settings";
import { objectToURLSearchParams } from "@ledgerhq/live-common/wallet-api/helpers";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { usesEncodedAccountIdFormat } from "@ledgerhq/live-common/wallet-api/utils/deriveAccountIdForManifest";
import { useWalletFeaturesConfig, useFeatureFlags } from "@features/platform-feature-flags";
import type { Feature, FeatureId } from "@shared/feature-flags";
import { validateInfoDialogParams } from "@ledgerhq/live-common/wallet-api/validation/validateInfoDialogParams";
import type { InfoDialogParams } from "@ledgerhq/live-common/wallet-api/validation/validateInfoDialogParams";
import { setPtxInfoDialog } from "~/renderer/reducers/ptxInfoDialog";
import { createOpenActionDialogHandler } from "./actionDialogStore";
import { createOpenActionMenuDialogHandler } from "./actionMenuDialogStore";
import { useOperationDetailsHandlers } from "LLD/features/OperationDetails/hooks/useOperationDetailsHandlers";

export function usePTXCustomHandlers(manifest: WebviewProps["manifest"], accounts: AccountLike[]) {
  const dispatch = useDispatch();
  const store = useStore();
  const { setDrawer } = React.useContext(context);
  const exchangeEnabled = useDeviceIntentExchangeEnabled(manifest.id);
  const operationDetailsHandlers = useOperationDetailsHandlers();
  const { getRouteToPlatformApp } = useStake();
  const navigate = useNavigate();
  const { isEnabled } = useWalletFeaturesConfig("desktop");
  const featureFlagsMap = useFeatureFlags();
  const getFeature = useCallback(
    (id: FeatureId): Feature | null => featureFlagsMap[id] ?? null,
    [featureFlagsMap],
  );
  const stakeDepositEstimateHandlers = useStakeDepositEstimateHandlers(accounts);
  const walletState = useSelector(walletSelector);
  const locale = useSelector(localeSelector);
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const lastSeenDevice = useSelector(lastSeenDeviceSelector);
  const { state: liveAppRegistryState } = useRemoteLiveAppContext();
  const { state: localLiveAppState } = useLocalLiveAppContext();
  const syncAccountsById = useSyncAccountsById();

  // Helper to get manifest by ID - checks local first, then remote
  const getManifestById = useCallback(
    (liveAppId: string) => {
      // Check local manifests first (takes precedence)
      const localManifest = localLiveAppState?.find(app => app.id === liveAppId);
      if (localManifest) return localManifest;

      // Fall back to remote manifests
      return (
        liveAppRegistryState.value?.liveAppFilteredById?.[liveAppId] ||
        liveAppRegistryState.value?.liveAppById?.[liveAppId]
      );
    },
    [liveAppRegistryState, localLiveAppState],
  );

  const tracking = useMemo(
    () =>
      trackingWrapper(
        (
          eventName: string,
          properties?: Record<string, unknown> | null,
          mandatory?: boolean | null,
        ) =>
          track(
            eventName,
            {
              ...properties,
              flowInitiatedFrom: getTrackingRouteLiveAppSource(),
            },
            { mandatory: !!mandatory },
          ),
      ),
    [],
  );
  const flags = useMemo(() => ({ wallet40Ux: isEnabled }), [isEnabled]);

  const getAccount = useCallback(
    async (accountId: AnyAccountId): Promise<AccountLike | null> => {
      const foundAccount = accounts.find(acc => acc.id === accountId);

      if (foundAccount) {
        return foundAccount;
      }

      if (accountId.includes("+")) {
        const { accountId: parentAccountId } = decodeTokenAccountIdSync(accountId);

        const parentAccount = accounts.find(acc => isAccount(acc) && acc.id === parentAccountId);

        const { token } = await decodeTokenAccountId(accountId);

        if (parentAccount && token && isAccount(parentAccount)) {
          return makeEmptyTokenAccount(parentAccount, token);
        }
      }

      return null;
    },
    [accounts],
  );

  const startStakeFlow = useCallback(
    (props: {
      account: AccountLike;
      parentAccount: Account | undefined;
      alwaysShowNoFunds: StakeFlowProps["alwaysShowNoFunds"];
      entryPoint: StakeFlowProps["entryPoint"];
      source: StakeFlowProps["source"];
      returnTo?: string;
    }) => {
      const { account, parentAccount, alwaysShowNoFunds, entryPoint, source, returnTo } = props;
      const platformAppRoute = getRouteToPlatformApp(account, walletState, parentAccount, returnTo);

      if (alwaysShowNoFunds || account.spendableBalance.isZero()) {
        dispatch(
          openModal("MODAL_NO_FUNDS_STAKE", {
            account,
            parentAccount,
            entryPoint,
          }),
        );
      } else if (platformAppRoute) {
        // Convert state object to query parameters to trigger middleware in child app
        const stateObj = {
          ...platformAppRoute.state,
          returnTo,
        };
        const queryParams = objectToURLSearchParams(stateObj);

        // Push to history with both state and query params
        const searchStr = `?${queryParams.toString() ?? ""}`;

        navigate(`${platformAppRoute.pathname.toString()}${searchStr}`, {
          state: stateObj, // Keep state object for components that rely on it
        });
      } else {
        dispatch(openModal("MODAL_START_STAKE", { account, parentAccount, source }));
      }
    },
    [dispatch, getRouteToPlatformApp, navigate, walletState],
  );

  return useMemo<WalletAPICustomHandlers>(() => {
    return {
      ...createExchangeHandlers({
        exchangeEnabled,
        captureDrawerCleanup: () => {
          const drawer = platformAppDrawerStateSelector(store.getState());
          return () => {
            if (platformAppDrawerStateSelector(store.getState()) === drawer) {
              dispatch(closePlatformAppDrawer());
            }
          };
        },
        accounts,
        tracking,
        manifest,
        flags,
        getFeature,
        locale,
        counterValueCurrency: counterValueCurrency.ticker,
        deviceModelId: lastSeenDevice?.modelId,
        uiHooks: {
          "custom.exchange.start": ({ exchangeParams, onSuccess, onCancel }) => {
            dispatch(
              openExchangeDrawer({
                type: "EXCHANGE_START",
                ...exchangeParams,
                exchangeType: ExchangeType[exchangeParams.exchangeType],
                onResult: result => {
                  onSuccess(result.nonce, result.device, {
                    exchangeAppVersion: result.exchangeAppVersion,
                    signingAppName: result.signingAppName,
                    signingAppVersion: result.signingAppVersion,
                  });
                },
                onCancel: cancelResult => {
                  onCancel(cancelResult.error, cancelResult.device);
                },
              }),
            );
          },
          "custom.exchange.complete": ({ exchangeParams, onSuccess, onCancel }) => {
            dispatch(
              openExchangeDrawer({
                type: "EXCHANGE_COMPLETE",
                ...exchangeParams,
                onResult: (operation: Operation) => {
                  onSuccess(operation.hash);
                },
                onCancel: (error: Error) => {
                  onCancel(error);
                },
              }),
            );
          },
          "custom.exchange.error": ({ error, onSuccess }) => {
            dispatch(closePlatformAppDrawer());
            setDrawer(WebviewErrorDrawer, error);
            onSuccess();
          },
          "custom.isReady": async () => {
            console.info("Earn Live App Loaded");
          },
          "custom.exchange.swap": ({ exchangeParams, onSuccess, onCancel }) => {
            let cancelCalled = false;
            const safeOnCancel = (error: Error) => {
              if (!cancelCalled) {
                cancelCalled = true;
                onCancel(error);
              }
            };

            dispatch(
              openExchangeDrawer({
                type: "EXCHANGE_COMPLETE",
                ...exchangeParams,
                onResult: operation => {
                  if (operation && exchangeParams.swapId) {
                    onSuccess({
                      operationHash: operation.hash,
                      swapId: exchangeParams.swapId,
                    });
                  }
                },
                onCancel: safeOnCancel,
              }),
            );
          },
        },
      }),
      ...stakeDepositEstimateHandlers,
      "custom.navigate": async request => {
        const { action } = request.params || {};

        if (!action) {
          throw new Error("Missing action parameter");
        }

        if (action === "go-back") {
          // Handle back navigation using history
          navigate(-1);
          return { success: true };
        } else if (action === "redirect-provider") {
          const { currencyId, accountId, source } = request.params || {};

          if (!currencyId) {
            throw new Error("Missing currencyId parameter");
          }

          if (!accountId) {
            throw new Error("Missing accountId parameter");
          }

          // Find the account that matches the accountId
          const matchingAccountId = getAccountIdFromWalletAccountId(accountId);
          if (!matchingAccountId) {
            throw new Error("Invalid accountId format");
          }

          const matchingAccount = accounts.find(acc => acc.id === matchingAccountId);
          if (!matchingAccount) {
            throw new Error(`No matching account found for currency ${currencyId}`);
          }

          let parentAccount: Account | undefined;

          // Get parent account if it's a token account
          if (matchingAccount.type === "TokenAccount") {
            const tokenAccount = matchingAccount;
            const foundParentAccount = accounts.find(
              a => a.type === "Account" && a.id === tokenAccount.parentId,
            );
            parentAccount = foundParentAccount?.type === "Account" ? foundParentAccount : undefined;
          }

          startStakeFlow({
            account: matchingAccount,
            parentAccount,
            alwaysShowNoFunds: false,
            entryPoint: "get-funds",
            source,
          });
          return { success: true };
        }
        throw new Error("Unknown navigation action");
      },
      "custom.getFunds": async request => {
        const accountId = request.params?.accountId;

        if (!accountId) {
          throw new Error("accountId is required");
        }

        try {
          const id = getAccountIdFromWalletAccountId(accountId);
          if (!id) {
            throw new Error("Invalid accountId");
          }
          const account = await getAccount(id);

          if (!account) {
            throw new Error("Account not found");
          }

          dispatch(
            openModal("MODAL_NO_FUNDS_STAKE", {
              account,
              parentAccount: isTokenAccount(account)
                ? getParentAccount(account, accounts)
                : undefined,
            }),
          );

          return Promise.resolve();
        } catch (error) {
          logger.error("Error in custom.getFunds handler", error);
          throw error;
        }
      },
      "custom.getAccountIdFormats": async request => {
        const { liveAppIds } = request.params || {};

        if (!liveAppIds) {
          throw new Error("Missing liveAppIds parameter");
        }

        if (!Array.isArray(liveAppIds)) {
          throw new Error("liveAppIds must be an array");
        }

        try {
          const results: AccountIdFormatsResponse = {};

          // For each liveAppId, fetch the manifest and check if it uses uuid format
          for (const liveAppId of liveAppIds) {
            try {
              const fetchedManifest = getManifestById(liveAppId);

              if (fetchedManifest) {
                results[liveAppId] = usesEncodedAccountIdFormat(fetchedManifest)
                  ? "encoded"
                  : "uuid";
              } else {
                // If manifest not found, default to "encoded" (safer fallback)
                results[liveAppId] = "encoded";
              }
            } catch {
              // On error, default to "encoded" format
              results[liveAppId] = "encoded";
            }
          }

          return results;
        } catch (error) {
          logger.error("Error in custom.getAccountIdFormats handler", error);
          throw error;
        }
      },
      "custom.dialog.confirmation": createOpenActionDialogHandler(dispatch),
      "custom.dialog.menu": createOpenActionMenuDialogHandler(dispatch),
      "custom.syncAccount": async request => {
        const { fromAccountId, toAccountId } = request.params || {};
        if (!fromAccountId || !toAccountId) {
          return Promise.reject(new Error("Missing fromAccountId or toAccountId parameter"));
        }

        const syncIds: string[] = [];
        for (const id of [fromAccountId, toAccountId]) {
          const realId = getAccountIdFromWalletAccountId(id) ?? id;
          const account = accounts.find(acc => acc.id === realId);
          if (!account) continue;
          const syncId =
            account.type === "TokenAccount" ? getParentAccount(account, accounts).id : realId;
          syncIds.push(syncId);
        }
        syncAccountsById(syncIds);

        return Promise.resolve();
      },
      "custom.dialog.info": createDialogInfoHandler(dispatch),
      ...operationDetailsHandlers,
    };
  }, [
    accounts,
    tracking,
    manifest,
    exchangeEnabled,
    flags,
    getFeature,
    stakeDepositEstimateHandlers,
    locale,
    counterValueCurrency,
    lastSeenDevice,
    dispatch,
    store,
    setDrawer,
    navigate,
    startStakeFlow,
    getManifestById,
    getAccount,
    syncAccountsById,
    operationDetailsHandlers,
  ]);
}

export function createDialogInfoHandler(dispatch: Dispatch) {
  return async (request: { params?: InfoDialogParams }) => {
    const validated = validateInfoDialogParams(request.params, "custom.dialog.info");
    dispatch(setPtxInfoDialog(validated));
  };
}
