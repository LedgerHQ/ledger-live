import React, { useCallback } from "react";
import { SettingsHomeTitle } from "@features/flow-settings/native";
import { unlockDeveloperTools } from "~/actions/settings";
import { useDispatch } from "~/context/hooks";

type SettingsHomeHeaderTitleProps = Readonly<{ title: string }>;

/** The Settings home title of the nav bar: its fifth tap shows the Developer and Debug rows. */
export function SettingsHomeHeaderTitle({ title }: SettingsHomeHeaderTitleProps) {
  const dispatch = useDispatch();
  const onUnlockDeveloperTools = useCallback(() => {
    dispatch(unlockDeveloperTools());
  }, [dispatch]);

  return (
    <SettingsHomeTitle
      title={title}
      onUnlockDeveloperTools={onUnlockDeveloperTools}
      testID="settings-home-title"
    />
  );
}
