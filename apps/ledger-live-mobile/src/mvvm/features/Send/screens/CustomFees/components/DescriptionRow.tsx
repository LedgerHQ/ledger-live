import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";

type DescriptionRowProps = Readonly<{
  label: string;
  value: string;
}>;

export function DescriptionRow({ label, value }: DescriptionRowProps) {
  return (
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <Text typography="body3" lx={{ color: "muted" }}>
        {label}
      </Text>
      <Text typography="body3SemiBold" lx={{ color: "base" }}>
        {value}
      </Text>
    </Box>
  );
}
