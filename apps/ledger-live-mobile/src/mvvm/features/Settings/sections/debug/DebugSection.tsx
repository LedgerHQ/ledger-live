import React, { useCallback, useMemo } from "react";
import {
  DebugHub,
  DebugSectionMenu,
  isOpenableMenu,
  RemoveAllAccountsRow,
  type DebugSectionId,
} from "@features/flow-settings-debug";
import { useMobileDebugNavigation } from "./useMobileDebugNavigation";
import { useMobileDebugSettingsPort } from "./useMobileDebugSettingsPort";
import { useDispatch } from "~/context/hooks";
import { dangerouslyOverrideState } from "~/actions/settings";
import { INITIAL_STATE as INITIAL_ACCOUNTS_STATE } from "~/reducers/accounts";

type DebugSectionProps = Readonly<{ debugSection?: DebugSectionId }>;

/** The Debug section of the new Settings on mobile: the hub, or one of its sections. */
export function DebugSection({ debugSection }: DebugSectionProps) {
  const settings = useMobileDebugSettingsPort();
  const navigation = useMobileDebugNavigation();
  const port = useMemo(() => ({ settings, navigation }), [settings, navigation]);
  const dispatch = useDispatch();
  const removeAllAccounts = useCallback(() => {
    dispatch(dangerouslyOverrideState({ accounts: INITIAL_ACCOUNTS_STATE }));
  }, [dispatch]);

  if (isOpenableMenu(debugSection, "mobile")) {
    return (
      <DebugSectionMenu section={debugSection} platform="mobile" port={port}>
        {debugSection === "generators" && (
          <RemoveAllAccountsRow removeAllAccounts={removeAllAccounts} />
        )}
      </DebugSectionMenu>
    );
  }

  return <DebugHub platform="mobile" port={port} />;
}
