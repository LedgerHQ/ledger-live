import {
  handlers as perpsHandlers,
  type PerpsDepositUiParams,
  type PerpsSignRequest,
  type PerpsWithdrawUiParams,
} from "@ledgerhq/live-common/wallet-api/Perps/server";
import { track } from "@shared/analytics";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import type { AccountLike } from "@ledgerhq/types-live";
import { context as drawerContext, setDrawer } from "~/renderer/drawers/Provider";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { useOpenAssetFlow } from "LLD/features/ModularDialog/hooks/useOpenAssetFlow";
import { useStore } from "LLD/hooks/redux";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { openPerpsSign } from "../screens/PerpsSign/PerpsSignDialog";
import { openPerpsDeposit } from "../screens/PerpsDeposit/PerpsDepositDialog";
import { openPerpsWithdraw } from "../screens/PerpsWithdraw/PerpsWithdrawDialog";
import {
  beginDepositRequest,
  cancelDepositRequest,
} from "@ledgerhq/live-common/wallet-api/Perps/deposit/request";
import {
  beginMigrationRequest,
  cancelMigrationRequest,
  getMigrationRequestId,
  rejectMigrationRequest,
  settleMigrationRequest,
} from "@ledgerhq/live-common/wallet-api/Perps/migrationRequest";
import { HYPERCORE_CURRENCY_ID } from "@ledgerhq/live-common/wallet-api/Perps/constants";
import {
  beginWithdrawRequest,
  cancelWithdrawRequest,
} from "@ledgerhq/live-common/wallet-api/Perps/withdraw/request";

export function usePerpsHandlers(
  accounts: AccountLike[],
  manifest?: Pick<LiveAppManifest, "id" | "name">,
) {
  const manifestId = manifest?.id;
  const manifestName = manifest?.name;

  const uiSigningExecute = useCallback(
    (request: PerpsSignRequest) => {
      openPerpsSign(request, manifestId !== undefined ? { manifestId, manifestName } : undefined);
    },
    [manifestId, manifestName],
  );

  const uiDepositExecute = useCallback((params: PerpsDepositUiParams) => {
    const request = beginDepositRequest();
    openPerpsDeposit(params);
    return request;
  }, []);

  const uiWithdrawExecute = useCallback((params: PerpsWithdrawUiParams) => {
    const request = beginWithdrawRequest();
    openPerpsWithdraw(params);
    return request;
  }, []);

  useEffect(() => cancelDepositRequest, []);
  useEffect(() => cancelWithdrawRequest, []);

  const { openAddAccountFlow } = useOpenAssetFlow(
    { location: ModularDrawerLocation.ADD_ACCOUNT },
    "perps",
  );

  const store = useStore();

  // The add account drawer shows a device or scan error and lets the user retry, so the last
  // one only fails the migration once the drawer closes without an account.
  const migrationError = useRef<Error | null>(null);
  const endMigrationRequest = useCallback(() => {
    const error = migrationError.current;
    migrationError.current = null;
    if (error) {
      rejectMigrationRequest(getMigrationRequestId(), error);
    } else {
      cancelMigrationRequest();
    }
  }, []);

  // Only called when the wallet has no Hyperliquid account at the legacy address. Hands back the
  // account the user continues with and the wallet accounts, so the server finds the one at the
  // legacy address even when the user added several and continued with another one. The flow
  // saves the accounts on Confirm, so the store has them by then.
  const uiMigrationExecute = useCallback(() => {
    const request = beginMigrationRequest();
    const id = getMigrationRequestId();
    migrationError.current = null;

    openAddAccountFlow(
      getCryptoCurrencyById(HYPERCORE_CURRENCY_ID),
      account => {
        migrationError.current = null;
        setDrawer();
        if (account.type === "Account") {
          settleMigrationRequest(id, [account, ...accountsSelector(store.getState())]);
        } else {
          cancelMigrationRequest(id);
        }
      },
      error => {
        migrationError.current = error;
      },
    );

    return request;
  }, [openAddAccountFlow, store]);

  // Closing the add account drawer reports nothing back, so a request still pending once the
  // drawer is closed was abandoned, or failed if the drawer showed an error. Only one runs at a
  // time: starting one cancels the previous.
  const { state: drawerState } = useContext(drawerContext);
  const wasDrawerOpen = useRef(false);
  useEffect(() => {
    if (wasDrawerOpen.current && !drawerState.open) {
      endMigrationRequest();
    }
    wasDrawerOpen.current = drawerState.open;
  }, [drawerState.open, endMigrationRequest]);

  useEffect(() => endMigrationRequest, [endMigrationRequest]);

  return useMemo<WalletAPICustomHandlers>(() => {
    return perpsHandlers({
      accounts,
      uiHooks: {
        "signing.execute": uiSigningExecute,
        "deposit.execute": uiDepositExecute,
        "withdraw.execute": uiWithdrawExecute,
        "migration.execute": uiMigrationExecute,
      },
      track,
    });
  }, [accounts, uiSigningExecute, uiDepositExecute, uiWithdrawExecute, uiMigrationExecute]);
}
