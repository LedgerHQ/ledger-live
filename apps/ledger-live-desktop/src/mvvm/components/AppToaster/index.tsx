import React from "react";
import { Toaster } from "@ledgerhq/lumen-ui-react";

export function AppToaster() {
  return <Toaster position="bottom-right" maxItems={3} />;
}
