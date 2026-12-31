import React from "react";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import type { AddAccountViewProps } from "./AddAccountView.types";

type AddAccountHeaderProps = Readonly<Pick<AddAccountViewProps, "title" | "notice">>;

export function AddAccountHeader({ title, notice }: AddAccountHeaderProps) {
  return (
    <Box lx={{ gap: "s8", paddingHorizontal: "s16", paddingTop: "s8", paddingBottom: "s16" }}>
      <Text typography="heading4SemiBold" lx={{ color: "base" }}>
        {title}
      </Text>
      {notice ? (
        <Text typography="body2" lx={{ color: "muted" }}>
          {notice}
        </Text>
      ) : null}
    </Box>
  );
}
