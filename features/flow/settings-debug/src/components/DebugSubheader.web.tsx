import React from "react";
import {
  NavBarBackButton,
  Subheader,
  SubheaderCount,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
import type { DebugSubheaderProps } from "./DebugSubheader.types";

export function DebugSubheader({ title, entryCount, backLabel, onBack }: DebugSubheaderProps) {
  return (
    <Subheader>
      <SubheaderRow>
        <NavBarBackButton aria-label={backLabel} onClick={onBack} />
        <SubheaderTitle as="h2">{title}</SubheaderTitle>
        {entryCount !== undefined && <SubheaderCount value={entryCount} />}
      </SubheaderRow>
    </Subheader>
  );
}
