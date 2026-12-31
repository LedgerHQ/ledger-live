import { useCallback } from "react";

import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AssetCategory } from "@domain/api-aggregated-assets";
import { Account, AccountLike } from "@ledgerhq/types-live";
import { ModularDrawerVisibleParams } from "@ledgerhq/live-common/modularDrawer/types/visibility";
import { useDispatch } from "LLD/hooks/redux";
import { openModalWithReceiveFlow } from "LLD/features/Receive/openReceiveFlow";
import { getCurrentTrackingPage } from "@shared/analytics";
import { failOperation } from "@shared/observability-operations";
import { setDrawer } from "~/renderer/drawers/Provider";
import { GlobalModalData, ModalData } from "~/renderer/modals/types";
import ModularDrawerAddAccountFlowManager from "../../AddAccountDrawer/ModularDrawerAddAccountFlowManager";
import { ADD_ACCOUNT_OPERATION } from "../../AddAccountDrawer/domain";
import { useModularDialogAnalytics } from "../analytics/useModularDialogAnalytics";
import { CloseButton } from "../components/CloseButton";
import type { EnhancedModularDrawerConfiguration } from "@ledgerhq/live-common/wallet-api/ModularDrawer/types";
import {
  setFlowValue,
  setSourceValue,
  openDialog,
  closeDialog,
} from "~/renderer/reducers/modularDialog";

function selectCurrencyDialog(
  dispatch: ReturnType<typeof useDispatch>,
  onAssetSelected: (currency: CryptoOrTokenCurrency) => void,
  currencyIds?: string[],
  onClose?: () => void,
  dialogConfiguration?: EnhancedModularDrawerConfiguration,
  categories?: readonly AssetCategory[],
): void {
  const filteredCurrencies = currencyIds ?? [];

  dispatch(
    openDialog({
      currencies: filteredCurrencies,
      categories,
      areCurrenciesFiltered: filteredCurrencies.length > 0,
      onAssetSelected,
      dialogConfiguration: dialogConfiguration ?? {
        assets: { leftElement: "undefined", rightElement: "balance" },
        networks: { leftElement: "numberOfAccounts", rightElement: "balance" },
      },
      onClose,
    }),
  );
}

export function useOpenAssetFlow<Name extends keyof GlobalModalData = keyof GlobalModalData>(
  modularDrawerVisibleParams: ModularDrawerVisibleParams,
  source: string,
  modalNameToReopen?: Name,
  extraModalData?: Omit<NonNullable<GlobalModalData[Name]>, "account" | "parentAccount">,
) {
  const dispatch = useDispatch();
  const { trackModularDialogEvent } = useModularDialogAnalytics();

  const handleClose = useCallback(() => {
    setDrawer();
    trackModularDialogEvent("button_clicked", {
      button: "Close",
      page: getCurrentTrackingPage({ fallback: "Unknown" }),
    });
  }, [trackModularDialogEvent]);

  const openAddAccountFlow = useCallback(
    (
      currency: CryptoOrTokenCurrency,
      onAccountSelected?: (account: AccountLike, parentAccount?: Account) => void,
    ) => {
      dispatch(closeDialog());
      dispatch(setFlowValue("add account"));
      dispatch(setSourceValue(source));

      const onClose = () => {
        failOperation(ADD_ACCOUNT_OPERATION, "ABANDONED", { attributes: { trigger: "close" } });
        setDrawer();
        trackModularDialogEvent("button_clicked", {
          button: "Close",
          page: getCurrentTrackingPage({ fallback: "Unknown" }),
        });
      };

      const onFlowFinishedWithModalReopen = (account: AccountLike, parentAccount?: Account) => {
        setDrawer();
        if (modalNameToReopen) {
          // openModal's payload creator collapses ModalData[Name] to `never` for a generic
          // Name, so we assert the merged payload back to the modal's data type.
          dispatch(
            openModalWithReceiveFlow(modalNameToReopen, {
              ...extraModalData,
              account,
              parentAccount,
            } as ModalData[Name]),
          );
        }
      };

      setDrawer(
        ModularDrawerAddAccountFlowManager,
        {
          currency,
          onAccountSelected: modalNameToReopen ? onFlowFinishedWithModalReopen : onAccountSelected,
        },
        {
          closeButtonComponent: CloseButton,
          onRequestClose: onClose,
          hideWhileExecutorDialogOpen: true,
        },
      );
    },
    [dispatch, extraModalData, modalNameToReopen, source, trackModularDialogEvent],
  );

  const openAssetFlow = useCallback(
    (
      dialogConfiguration?: EnhancedModularDrawerConfiguration,
      currencyIds?: string[],
      categories?: readonly AssetCategory[],
    ) => {
      dispatch(setFlowValue(modularDrawerVisibleParams.location));
      dispatch(setSourceValue(source));
      selectCurrencyDialog(
        dispatch,
        openAddAccountFlow,
        currencyIds,
        handleClose,
        dialogConfiguration,
        categories,
      );
    },
    [dispatch, handleClose, modularDrawerVisibleParams, openAddAccountFlow, source],
  );

  return {
    openAssetFlow,
    openAddAccountFlow,
  };
}
