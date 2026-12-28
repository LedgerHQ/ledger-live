import { useCallback } from "react";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { AssetCategory } from "@domain/api-aggregated-assets";
import { toReceiveTarget } from "@features/flow-receive";
import { openReceiveAddressDialog } from "@features/flow-receive/state";
import { useDispatch } from "LLD/hooks/redux";
import { pickReceiveAccount, type ReceiveChoice } from "~/renderer/modals/Receive/entry";
import type { ThunkResult } from "~/renderer/actions/types";

const REQUEST_SOURCE = "pay";

// Card top-ups only support stablecoins; filter MAD server-side by category so the
// user can still pick any supported network without exploding the request URL.
const REQUEST_CATEGORIES = [AssetCategory.Stablecoins] as const;

/**
 * The receive address dialog on the picked account, whatever `newReceiveFlow` says. An account the
 * account model does not know yet opens the legacy receive modal.
 */
const openRequestReceive =
  (choice: ReceiveChoice): ThunkResult =>
  (dispatch, getState) => {
    const target = toReceiveTarget(getState().accountEntries, choice.accountId, choice.assetId);
    if (!target) {
      dispatch(choice.openLegacy({}));
      return;
    }
    dispatch(openReceiveAddressDialog({ ...target, source: REQUEST_SOURCE }));
  };

export type UsePayTabRequestReceive = Readonly<{
  open: () => void;
}>;

export function usePayTabRequestReceive(): UsePayTabRequestReceive {
  const dispatch = useDispatch();

  const open = useCallback(() => {
    pickReceiveAccount(
      {
        flow: ModularDrawerLocation.RECEIVE_FLOW,
        source: REQUEST_SOURCE,
        categories: REQUEST_CATEGORIES,
      },
      choice => dispatch(openRequestReceive(choice)),
      dispatch,
    );
  }, [dispatch]);

  return { open };
}
