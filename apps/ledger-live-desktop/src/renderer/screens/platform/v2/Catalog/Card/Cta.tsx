import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { PropsCta } from "./types";

export function Cta({ text }: PropsCta) {
  return (
    <div className="hidden min-w-[100px] flex-1 items-center justify-end md:flex">
      <Button
        appearance="accent"
        size="sm"
        className="max-w-full"
        render={<span role="presentation" tabIndex={-1} />} // NOSONAR: decorative, the card is the control
      >
        <span className="min-w-0 truncate">{text}</span>
      </Button>
    </div>
  );
}
