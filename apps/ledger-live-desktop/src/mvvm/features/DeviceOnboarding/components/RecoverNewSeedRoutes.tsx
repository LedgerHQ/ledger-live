import React, {
  createContext,
  lazy,
  Suspense,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { Route, Routes, useLocation, useMatch, type Location } from "react-router";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "../utils/routes";

const NewSeedOpen = createContext(false);
export const useRecoverNewSeedOpen = () => useContext(NewSeedOpen);
const RecoverNewSeedCompletion = lazy(() => import("./RecoverNewSeedCompletion"));

const setupRoutes = new Set([
  DEVICE_ONBOARDING_CONNECT_ROUTE,
  "/settings/debug/deviceOnboarding",
  "/settings/developer/device-onboarding-qa",
  "/devtools",
]);

function useRecoverSetupRoute() {
  const location: Location<RecoverState | null> = useLocation();
  const recover = useMatch("/recover/:appId");
  const setup = location.state?.deviceOnboardingLocation;
  const background = recover && setup && setupRoutes.has(setup.pathname) ? setup : undefined;
  const setupLocation = background ?? (setupRoutes.has(location.pathname) ? location : undefined);
  const [pending, setPending] = useState(() =>
    background && location.state?.newSeedCompletion
      ? {
          setupKey: background.key,
          completion: location.state.newSeedCompletion,
          setupDevice: location.state.setupDevice,
        }
      : null,
  );
  if (pending && setupLocation?.key !== pending.setupKey) setPending(null);
  return { setupLocation, isOpen: !!background, pending };
}

/** Keep the setup route mounted while Recover uses its device. */
export function RecoverNewSeedRoutes({
  children,
  player,
}: Readonly<{ children: ReactNode; player: ReactNode }>) {
  const { setupLocation, isOpen, pending } = useRecoverSetupRoute();
  const { t } = useTranslation();
  const recoverRef = useRef<HTMLElement>(null);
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

  if (pending && !isOpen && setupLocation?.key === pending.setupKey) {
    return (
      <Suspense fallback={null}>
        <RecoverNewSeedCompletion {...pending.completion} setupDevice={pending.setupDevice} />
      </Suspense>
    );
  }

  return (
    <NewSeedOpen.Provider value={isOpen}>
      <div className="contents" inert={isOpen} aria-hidden={isOpen || undefined}>
        {!pending && <Routes location={setupLocation}>{children}</Routes>}
      </div>
      {isOpen && (
        <section ref={recoverRef} aria-label={t("myWallet.backupHub.recover.title")} tabIndex={-1}>
          <Routes>
            <Route path="/recover/:appId" element={player} />
          </Routes>
        </section>
      )}
    </NewSeedOpen.Provider>
  );
}
