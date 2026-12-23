import React from "react";
import { Text } from "@ledgerhq/lumen-ui-rnative";

export function AddAccountSectionTitle({ title }: Readonly<{ title: string }>) {
  return (
    <Text typography="body2" lx={{ color: "muted", paddingVertical: "s8" }}>
      {title}
    </Text>
  );
}
