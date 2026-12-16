import React from "react";
import { Text } from "@ledgerhq/lumen-ui-rnative";

export const accountsCount = ({ label }: { label: string }) => (
  <Text typography="body3" lx={{ color: "muted" }}>
    {label}
  </Text>
);
