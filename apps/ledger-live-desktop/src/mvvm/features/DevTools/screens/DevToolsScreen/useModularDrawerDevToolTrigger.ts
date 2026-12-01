import { useMemo, useState } from "react";
import type { ModularDrawerToolTrigger } from "@devtools/bindings";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import {
  EnhancedModularDrawerConfigurationSchema,
  type EnhancedModularDrawerConfiguration,
} from "@ledgerhq/live-common/wallet-api/ModularDrawer/types";
import { useOpenAssetFlow } from "LLD/features/ModularDialog/hooks/useOpenAssetFlow";
import { useOpenAssetAndAccount } from "LLD/features/ModularDialog/hooks/useOpenAssetAndAccount";
import { useDispatch } from "LLD/hooks/redux";
import {
  setFlowValue,
  setIsDebuggingDuplicates,
  setSourceValue,
} from "~/renderer/reducers/modularDialog";

type Elements = Parameters<ModularDrawerToolTrigger["actions"][number]["run"]>[0];

const LOCATIONS = [
  { value: ModularDrawerLocation.ADD_ACCOUNT, label: "Add Account" },
  { value: ModularDrawerLocation.LIVE_APP, label: "Live App" },
];

const LIVE_APPS = [
  { value: "earn", label: "Earn" },
  { value: "buy-sell", label: "Buy Sell" },
  { value: "swap-live-app", label: "Swap" },
];

const INITIAL_ELEMENTS: Elements = {
  assetsLeft: "undefined",
  assetsRight: "balance",
  networksLeft: "numberOfAccounts",
  networksRight: "balance",
};

const NO_ELEMENTS = {
  assets: { leftElement: "undefined", rightElement: "undefined" },
  networks: { leftElement: "undefined", rightElement: "undefined" },
} as const;

const toConfiguration = (elements: Elements): EnhancedModularDrawerConfiguration =>
  EnhancedModularDrawerConfigurationSchema.parse({
    assets: { leftElement: elements.assetsLeft, rightElement: elements.assetsRight },
    networks: { leftElement: elements.networksLeft, rightElement: elements.networksRight },
  });

/** Opens the Modular Dialog from the entry point the DevTools user picks. */
export function useModularDrawerDevToolTrigger(): ModularDrawerToolTrigger {
  const dispatch = useDispatch();
  const [location, setLocation] = useState<string>(ModularDrawerLocation.ADD_ACCOUNT);
  const [liveApp, setLiveApp] = useState(LIVE_APPS[0].value);
  const [reopenReceive, setReopenReceive] = useState(false);
  const isLiveApp = location === ModularDrawerLocation.LIVE_APP;

  const { openAssetFlow } = useOpenAssetFlow(
    isLiveApp
      ? { location: ModularDrawerLocation.LIVE_APP, liveAppId: liveApp }
      : { location: ModularDrawerLocation.ADD_ACCOUNT },
    "receive",
    reopenReceive && !isLiveApp ? "MODAL_RECEIVE" : undefined,
  );
  const { openAssetAndAccount } = useOpenAssetAndAccount();

  return useMemo(
    () => ({
      initialElements: INITIAL_ELEMENTS,
      controls: [
        {
          kind: "choice",
          id: "location",
          label: "Entry point",
          options: LOCATIONS,
          value: location,
          onChange: setLocation,
        },
        isLiveApp
          ? {
              kind: "choice",
              id: "live-app",
              label: "Live App",
              options: LIVE_APPS,
              value: liveApp,
              onChange: setLiveApp,
            }
          : {
              kind: "toggle",
              id: "reopen-receive",
              label: "Open Receive modal after adding an account",
              value: reopenReceive,
              onChange: setReopenReceive,
            },
      ],
      actions: [
        {
          id: "open",
          label: "Debug Dialog",
          run: elements => {
            const drawerConfiguration = toConfiguration(elements);
            if (isLiveApp) {
              dispatch(setFlowValue("Dev Tool"));
              dispatch(setSourceValue("Dev Tool"));
              openAssetAndAccount({ drawerConfiguration });
            } else {
              openAssetFlow(drawerConfiguration);
            }
          },
        },
        {
          id: "duplicates",
          label: "Debug Duplicates",
          appearance: "gray",
          run: () => {
            dispatch(setIsDebuggingDuplicates(true));
            openAssetFlow(NO_ELEMENTS);
          },
        },
      ],
    }),
    [location, liveApp, reopenReceive, isLiveApp, dispatch, openAssetFlow, openAssetAndAccount],
  );
}
