import React, { type ReactNode } from "react";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";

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
    <Box
      lx={{ alignItems: "center", gap: "s16", paddingHorizontal: "s16", paddingTop: "s32" }}
      testID={testID}
    >
      {lock}
      <Spinner size={32} />
      <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
        {title}
      </Text>
    </Box>
  );
}
