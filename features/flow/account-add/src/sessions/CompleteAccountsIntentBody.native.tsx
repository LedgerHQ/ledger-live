import React, { type ReactNode } from "react";
import { Box, ListItemTitle } from "@ledgerhq/lumen-ui-rnative";

export type CompleteAccountsIntentBodyProps = {
  readonly title: string;
  readonly testID: string;
  readonly lock: ReactNode;
};

export function CompleteAccountsIntentBody({
  title,
  testID,
  lock,
}: CompleteAccountsIntentBodyProps) {
  return (
    <Box testID={testID}>
      {lock}
      <ListItemTitle>{title}</ListItemTitle>
    </Box>
  );
}
