import { toDebugPath } from "@features/flow-settings-debug";
import { DESKTOP_DEBUG_SCREEN_ROUTES } from "LLD/features/Settings/sections/debugScreenRoutes";

export const OS_UPDATES_DEBUG_ROUTES = {
  hub: DESKTOP_DEBUG_SCREEN_ROUTES.osUpdates,
  gallery: `${DESKTOP_DEBUG_SCREEN_ROUTES.osUpdates}/gallery`,
  orchestrator: `${DESKTOP_DEBUG_SCREEN_ROUTES.osUpdates}/orchestrator`,
  featuresAndFlows: `/settings/${toDebugPath({ kind: "menu", section: "featuresAndFlows" })}`,
} as const;
