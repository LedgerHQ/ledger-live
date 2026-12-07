import React from "react";
import SettingsRow from "~/components/SettingsRow";
import Switch from "~/components/Switch";
import { useMobileRecoverDeeplinks } from "LLM/features/Settings/sections/debug/useMobileRecoverDeeplinks";

export function RecoverUpsellRow() {
  const { recoverDeeplinks, setProdDeeplinks } = useMobileRecoverDeeplinks();
  if (!recoverDeeplinks) return null;

  return (
    <SettingsRow
      title="Ledger Recover deeplinks environment"
      desc={`Enable the production mode of Recover to have access to prod deeplinks, in dev or staging builds (current env is "${recoverDeeplinks.id}")`}
    >
      <Switch value={recoverDeeplinks.isProd} onValueChange={setProdDeeplinks} />
    </SettingsRow>
  );
}
