import React from "react";
import { Skeleton } from "@ledgerhq/lumen-ui-rnative";

export function ValueSkeleton(props: Readonly<{ testID: string }>) {
  return (
    <Skeleton testID={props.testID} lx={{ height: "s16", width: "s80", borderRadius: "full" }} />
  );
}
