import { useCallback, useMemo, useState } from "react";
import { Alert } from "react-native";
import type { ModularDrawerToolTrigger } from "@devtools/bindings";
import {
  EnhancedModularDrawerConfigurationSchema,
  type EnhancedModularDrawerConfiguration,
} from "@ledgerhq/live-common/wallet-api/ModularDrawer/types";
import { useModularDrawerController } from "LLM/features/ModularDrawer/hooks/useModularDrawerController";

type Elements = Parameters<ModularDrawerToolTrigger["actions"][number]["run"]>[0];

const NO_ELEMENT = "undefined";

const withoutNoElement = <T extends string | undefined>(value: T) =>
  value === NO_ELEMENT ? undefined : value;

const toConfiguration = (elements: Elements): EnhancedModularDrawerConfiguration => {
  const { assets, networks } = EnhancedModularDrawerConfigurationSchema.parse({
    assets: { leftElement: elements.assetsLeft, rightElement: elements.assetsRight },
    networks: { leftElement: elements.networksLeft, rightElement: elements.networksRight },
  });
  return {
    assets: {
      leftElement: withoutNoElement(assets?.leftElement),
      rightElement: withoutNoElement(assets?.rightElement),
    },
    networks: {
      leftElement: withoutNoElement(networks?.leftElement),
      rightElement: withoutNoElement(networks?.rightElement),
    },
  };
};

/** Opens the Modular Drawer with the settings the DevTools user picks. */
export function useModularDrawerDevToolTrigger(): ModularDrawerToolTrigger {
  const { openDrawer } = useModularDrawerController();
  const [enableAccountSelection, setEnableAccountSelection] = useState(true);
  const [enableOnAccountSelected, setEnableOnAccountSelected] = useState(true);

  const onAccountSelected = useCallback(() => {
    Alert.alert("Account Selected", "An account has been selected via MAD flow");
  }, []);

  return useMemo(() => {
    const open = (elements: Elements) => {
      const { assets, networks } = toConfiguration(elements);
      openDrawer({
        enableAccountSelection,
        onAccountSelected: enableOnAccountSelected ? onAccountSelected : undefined,
        flow: "debug_flow",
        source: "debug_source",
        assetsConfiguration: assets,
        networksConfiguration: networks,
      });
    };
    return {
      controls: [
        {
          kind: "toggle",
          id: "account-selection",
          label: "Add Account / Account Selection",
          description: "Allow users to add an account or select specific accounts",
          value: enableAccountSelection,
          onChange: setEnableAccountSelection,
        },
        {
          kind: "toggle",
          id: "selection-callback",
          label: "Selection Callback",
          description: "Enable callback when account is selected",
          value: enableOnAccountSelected,
          onChange: setEnableOnAccountSelected,
        },
      ],
      actions: [{ id: "open", label: "Open Modular Drawer", run: open }],
    };
  }, [openDrawer, onAccountSelected, enableAccountSelection, enableOnAccountSelected]);
}
