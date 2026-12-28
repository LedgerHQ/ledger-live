import React from "react";
import { Subheader, SubheaderRow, SubheaderTitle } from "@ledgerhq/lumen-ui-react";

const SectionTitle = ({ children }: { children: string }) => (
  <Subheader>
    <SubheaderRow>
      <SubheaderTitle className="body-1-semi-bold">{children}</SubheaderTitle>
    </SubheaderRow>
  </Subheader>
);

export default SectionTitle;
