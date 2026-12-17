import React, { createContext, useContext, type ReactNode } from "react";
import { Route, Routes, useLocation, useMatch, type Location } from "react-router";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "../utils/routes";

const RestoreOpen = createContext(false);
export const useRecoverRestoreOpen = () => useContext(RestoreOpen);

const setupRoutes = new Set([
  DEVICE_ONBOARDING_CONNECT_ROUTE,
  "/settings/debug/deviceOnboarding",
  "/settings/developer/device-onboarding-qa",
  "/devtools",
]);

/** Keep the setup route mounted while Recover uses its device. */
export function RecoverRestoreRoutes({
  children,
  player,
}: Readonly<{ children: ReactNode; player: ReactNode }>) {
  const location: Location<RecoverState | null> = useLocation();
  const recover = useMatch("/recover/:appId");
  const setup = location.state?.deviceOnboardingLocation;
  const background = recover && setup && setupRoutes.has(setup.pathname) ? setup : undefined;
  const setupLocation = background ?? (setupRoutes.has(location.pathname) ? location : undefined);

  return (
    <RestoreOpen.Provider value={!!background}>
      <Routes location={setupLocation}>{children}</Routes>
      {background && (
        <Routes>
          <Route path="/recover/:appId" element={player} />
        </Routes>
      )}
    </RestoreOpen.Provider>
  );
}
