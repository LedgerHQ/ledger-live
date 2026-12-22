import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { Building, CheckmarkCircleFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { App } from "@ledgerhq/types-live";
import { isLedgerApp } from "@ledgerhq/live-common/apps/developer";

type Props = {
  app: Pick<App, "authorName">;
};

/** Who develops the app: Ledger (check icon) or a community developer (building icon). Blank when unknown. */
export default function AppDeveloper({ app }: Props) {
  const label = app.authorName?.trim();
  if (!label) return null;

  return (
    <Box
      lx={{ flexDirection: "row", alignItems: "center", flexShrink: 1, paddingLeft: "s12" }}
      testID="manager-app-developer"
    >
      {isLedgerApp(app) ? (
        <CheckmarkCircleFill size={16} color="interactive" />
      ) : (
        <Building size={16} color="muted" />
      )}
      <Text
        typography="body3"
        numberOfLines={1}
        lx={{ color: "muted", marginLeft: "s8", flexShrink: 1 }}
      >
        {label}
      </Text>
    </Box>
  );
}
