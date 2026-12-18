import type { ReceiveToolTrigger } from "@devtools/bindings";
import { useDispatch, useStore } from "LLD/hooks/redux";
import { openReceiveFlow, type OpenReceiveFlowData } from "LLD/features/Receive";
import { closeModal } from "~/renderer/actions/modals";
import { useDeepLinkHandler } from "~/renderer/hooks/useDeeplinking/useDeepLinkHandler";
import { toReceiveTarget } from "@features/flow-receive";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { closeReceiveAddressDialog } from "@features/flow-receive/state";

export function useReceiveDevToolTrigger(): ReceiveToolTrigger {
  const dispatch = useDispatch();
  const store = useStore();
  const { handler } = useDeepLinkHandler();
  const reopenReceive = (data: OpenReceiveFlowData) => {
    dispatch(closeModal("MODAL_RECEIVE"));
    dispatch(closeReceiveAddressDialog());
    setTimeout(() => void dispatch(openReceiveFlow(data)));
  };
  return {
    onReceive: ({ accountUUID, assetId }) => {
      const asset = CryptoOrTokenCurrencyIdSchema.safeParse(assetId);
      const target =
        asset.success && toReceiveTarget(store.getState().accountEntries, accountUUID, asset.data);
      if (target) reopenReceive({ target, sourcePage: "DevTools" });
    },
    onPickAsset: () => reopenReceive({ sourcePage: "DevTools" }),
    onOpenDeeplink: url => handler(url, false),
  };
}
