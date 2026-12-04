import type { ReactNode } from "react";
import {
  Box,
  Subheader,
  SubheaderDescription,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";

export function Section({
  title,
  description,
  children,
}: Readonly<{ title: string; description: string; children: ReactNode }>) {
  return (
    <Box lx={{ gap: "s12", paddingHorizontal: "s16", paddingVertical: "s16" }}>
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{title}</SubheaderTitle>
        </SubheaderRow>
        <SubheaderDescription>{description}</SubheaderDescription>
      </Subheader>
      {children}
    </Box>
  );
}
