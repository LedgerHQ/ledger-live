import { useCallback, useEffect, useMemo, useRef } from "react";
import { matchPath, useLocation } from "react-router";
import { useBridgeSync } from "@ledgerhq/live-common/bridge/react/index";
import {
  applyAssetManagementUpdate,
  type AssetManagementSettingsPort,
  type AssetManagementSettingsValues,
  type AssetManagementSideEffects,
  type AssetManagementUpdate,
} from "@features/flow-settings-asset-management";
import { useDispatch } from "LLD/hooks/redux";
import {
  showToken as showTokenAction,
  useFilterTokenOperationsZeroAmount,
  useHideEmptyTokenAccounts,
} from "~/renderer/actions/settings";
import { useIsNewSettingsPage } from "../../hooks/useIsNewSettingsPage";
import { useCryptoAssetsSettings } from "./useCryptoAssetsSettings";
import { useHiddenTokenGroups } from "./useHiddenTokenGroups";

const ASSET_MANAGEMENT_PATH = "/settings/assetManagement";

function useIsAssetManagementShown(): boolean {
  const { pathname } = useLocation();
  const isNewSettingsPage = useIsNewSettingsPage(pathname);
  return isNewSettingsPage && matchPath(ASSET_MANAGEMENT_PATH, pathname) !== null;
}

/**
 * The Asset management section's part of the settings port: the legacy toggles with their env
 * and accounts ordering updates, the hidden tokens, and the crypto assets settings. Showing a token again resyncs the
 * accounts once, when the list closes or when Settings unmount, as the legacy section did.
 */
export function useAssetManagementSettingsAdapter(): AssetManagementSettingsPort {
  const dispatch = useDispatch();
  const sync = useBridgeSync();
  const [hideEmptyTokenAccounts, setHideEmptyTokenAccounts] = useHideEmptyTokenAccounts();
  const [filterTokenOperationsZeroAmount, setFilterTokenOperationsZeroAmount] =
    useFilterTokenOperationsZeroAmount();
  const hiddenTokens = useHiddenTokenGroups(useIsAssetManagementShown());
  const cryptoAssets = useCryptoAssetsSettings();
  const hasShownTokens = useRef(false);

  const values = useMemo<AssetManagementSettingsValues>(
    () => ({ hideEmptyTokenAccounts, filterTokenOperationsZeroAmount }),
    [hideEmptyTokenAccounts, filterTokenOperationsZeroAmount],
  );

  const effects = useMemo<AssetManagementSideEffects>(
    () => ({ setHideEmptyTokenAccounts, setFilterTokenOperationsZeroAmount }),
    [setHideEmptyTokenAccounts, setFilterTokenOperationsZeroAmount],
  );

  const setValue = useCallback(
    (update: AssetManagementUpdate) => applyAssetManagementUpdate(effects, update),
    [effects],
  );

  const showToken = useCallback(
    (tokenId: string) => {
      hasShownTokens.current = true;
      dispatch(showTokenAction(tokenId));
    },
    [dispatch],
  );

  const syncShownTokens = useCallback(() => {
    if (!hasShownTokens.current) return;
    hasShownTokens.current = false;
    sync({ type: "SYNC_ALL_ACCOUNTS", priority: 5, reason: "tokens-ignore-list-change" });
  }, [sync]);

  const syncShownTokensOnLeave = useRef(syncShownTokens);
  useEffect(() => {
    syncShownTokensOnLeave.current = syncShownTokens;
  }, [syncShownTokens]);
  useEffect(() => () => syncShownTokensOnLeave.current(), []);

  return useMemo(
    () => ({
      values,
      setValue,
      hiddenTokens,
      showToken,
      onHiddenTokensClosed: syncShownTokens,
      cryptoAssets,
    }),
    [values, setValue, hiddenTokens, showToken, syncShownTokens, cryptoAssets],
  );
}
