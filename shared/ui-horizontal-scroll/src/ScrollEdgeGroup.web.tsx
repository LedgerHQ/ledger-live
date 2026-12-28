import React, { type ComponentPropsWithoutRef } from "react";
import { cn } from "@ledgerhq/lumen-design-core/cn";

/** Positioned wrapper that makes `ScrollEdge` arrows appear when the pointer is over it. */
export function ScrollEdgeGroup({ className, ...rest }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("group/horizontal-scroll relative", className)} {...rest} />;
}
