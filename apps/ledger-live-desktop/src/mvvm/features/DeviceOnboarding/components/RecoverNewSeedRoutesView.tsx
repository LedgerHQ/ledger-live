import React, { lazy, Suspense, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Route, Routes } from "react-router";
import {
  NewSeedOpen,
  type useRecoverNewSeedRoutesViewModel,
} from "./useRecoverNewSeedRoutesViewModel";

const RecoverNewSeedCompletion = lazy(() => import("./RecoverNewSeedCompletion"));

type Props = ReturnType<typeof useRecoverNewSeedRoutesViewModel> &
  Readonly<{ children: ReactNode; player: ReactNode }>;

export function RecoverNewSeedRoutesView({
  children,
  player,
  setupLocation,
  isOpen,
  recoverRef,
  resume,
}: Props) {
  const { t } = useTranslation();
  if (resume && !isOpen) {
    return (
      <Suspense fallback={null}>
        <RecoverNewSeedCompletion {...resume} />
      </Suspense>
    );
  }

  return (
    <NewSeedOpen.Provider value={isOpen}>
      <div className="contents" inert={isOpen} aria-hidden={isOpen || undefined}>
        {!resume && <Routes location={setupLocation}>{children}</Routes>}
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
