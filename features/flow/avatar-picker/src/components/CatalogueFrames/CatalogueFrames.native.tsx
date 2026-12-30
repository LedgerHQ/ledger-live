import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import type { CatalogueFrameProps } from "./CatalogueFrames.types";

export function OptionsFrame({ children }: Pick<CatalogueFrameProps, "children">) {
  return <Box lx={{ gap: "s8", alignSelf: "stretch" }}>{children}</Box>;
}

export function IconGridFrame({ children, label, testID }: CatalogueFrameProps) {
  return (
    <Box
      lx={{ gap: "s24", alignSelf: "stretch", padding: "s12" }}
      accessibilityLabel={label}
      testID={testID}
    >
      {children}
    </Box>
  );
}

export function IconRowFrame({ children }: Pick<CatalogueFrameProps, "children">) {
  return <Box lx={{ flexDirection: "row", justifyContent: "space-between" }}>{children}</Box>;
}

export function ColorSwatchesFrame({ children, label, testID }: CatalogueFrameProps) {
  return (
    <Box
      lx={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        alignSelf: "stretch",
        paddingHorizontal: "s12",
        paddingVertical: "s10",
        borderRadius: "full",
        backgroundColor: "muted",
      }}
      accessibilityLabel={label}
      testID={testID}
    >
      {children}
    </Box>
  );
}
