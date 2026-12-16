import React, { useCallback, useState } from "react";
import CreateLocalManifest from "LLD/features/CreateLocalManifest";
import { SettingsDeveloper } from "@features/flow-settings-developer";
import { useDesktopDeveloperPort } from "./useDesktopDeveloperPort";

/** The Developer section of the new Settings on desktop, shown in developer mode behind newSettings. */
export function DesktopDeveloperSection() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const openCreate = useCallback(() => setIsCreateOpen(true), []);
  const closeCreate = useCallback(() => setIsCreateOpen(false), []);
  const port = useDesktopDeveloperPort({ onCreateLocalApp: openCreate });
  return (
    <>
      <SettingsDeveloper port={port} testID="settings-developer" />
      <CreateLocalManifest isOpen={isCreateOpen} onClose={closeCreate} />
    </>
  );
}
