import React, { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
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
  const isOpen = !!background;
  const { t } = useTranslation();
  const recoverRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (isOpen) {
      const active = document.activeElement;
      returnFocus.current = active instanceof HTMLElement ? active : null;
      recoverRef.current?.focus();
    } else {
      returnFocus.current?.focus();
      returnFocus.current = null;
    }
  }, [isOpen]);

  return (
    <RestoreOpen.Provider value={isOpen}>
      <div className="contents" inert={isOpen} aria-hidden={isOpen || undefined}>
        <Routes location={setupLocation}>{children}</Routes>
      </div>
      {isOpen && (
        <div
          ref={recoverRef}
          role="region"
          aria-label={t("myWallet.backupHub.recover.title")}
          tabIndex={-1}
        >
          <Routes>
            <Route path="/recover/:appId" element={player} />
          </Routes>
        </div>
      )}
    </RestoreOpen.Provider>
  );
}
