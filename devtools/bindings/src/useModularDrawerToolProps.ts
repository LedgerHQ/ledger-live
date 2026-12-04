import { useCallback, useMemo } from "react";
import { useDispatch } from "react-redux";
import type { DevToolsConfig } from "@devtools/registry";
import { useFeature } from "@features/platform-feature-flags";
import { setOverride } from "@shared/feature-flags";

type ModularDrawerToolProps = Extract<DevToolsConfig[number], { id: "modular-drawer" }>["config"];

/** How a drawer opens is app routing: the host passes its own controls and actions. */
export type ModularDrawerToolTrigger = Omit<ModularDrawerToolProps, "flag">;

/** The feature flag of the Modular Drawer, per app. */
export type ModularDrawerFlagId = "lldModularDrawer" | "llmModularDrawer";

export function useModularDrawerToolProps(
  flagId: ModularDrawerFlagId,
  trigger: ModularDrawerToolTrigger,
): ModularDrawerToolProps {
  const dispatch = useDispatch();
  const feature = useFeature(flagId);
  const enabled = !!feature?.enabled;

  const setEnabled = useCallback(
    (nextEnabled: boolean) =>
      dispatch(setOverride({ key: flagId, value: { ...feature, enabled: nextEnabled } })),
    [dispatch, flagId, feature],
  );

  const { controls, actions, initialElements } = trigger;

  return useMemo(
    () => ({
      flag: { label: flagId, enabled, setEnabled },
      controls,
      actions,
      initialElements,
    }),
    [flagId, enabled, setEnabled, controls, actions, initialElements],
  );
}
