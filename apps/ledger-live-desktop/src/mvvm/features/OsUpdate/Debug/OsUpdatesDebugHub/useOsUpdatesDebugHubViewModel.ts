import { useCallback } from "react";
import { useNavigate } from "react-router";
import { OS_UPDATES_DEBUG_ROUTES } from "../debugRoutes";

export function useOsUpdatesDebugHubViewModel() {
  const navigate = useNavigate();

  return {
    onBack: useCallback(() => navigate(OS_UPDATES_DEBUG_ROUTES.featuresAndFlows), [navigate]),
    onOpenGallery: useCallback(() => navigate(OS_UPDATES_DEBUG_ROUTES.gallery), [navigate]),
    onOpenLiveFlow: useCallback(() => navigate(OS_UPDATES_DEBUG_ROUTES.orchestrator), [navigate]),
  };
}

export type OsUpdatesDebugHubViewModel = ReturnType<typeof useOsUpdatesDebugHubViewModel>;
