import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { SettingsRow } from "@features/flow-settings";
import { TrackScreen } from "@shared/analytics-react";
import { SecurityRowIcon } from "./components/SecurityRowIcon/SecurityRowIcon";
import { SecurityStateEvents } from "./components/SecurityStateEvents/SecurityStateEvents";
import type { SecurityViewProps } from "./Security.types";

export function SecurityView({ rows, stateEvents, testID }: SecurityViewProps) {
  return (
    <Box lx={{ gap: "s12", paddingTop: "s16" }} testID={testID}>
      <TrackScreen category="Settings" name="Security" />
      {rows.map(({ id, biometricKind, ...row }) => (
        <SettingsRow
          key={id}
          {...row}
          icon={<SecurityRowIcon id={id} biometricKind={biometricKind} />}
        />
      ))}
      <SecurityStateEvents events={stateEvents} />
    </Box>
  );
}
