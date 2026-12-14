import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { PropsCta } from "./types";

export function Cta({ text }: PropsCta) {
  return (
    <div className="hidden min-w-[100px] flex-1 items-center justify-end md:flex">
      <Button asChild appearance="accent" size="sm" className="max-w-full">
        <span>
          <span className="min-w-0 truncate">{text}</span>
        </span>
      </Button>
    </div>
  );
}
