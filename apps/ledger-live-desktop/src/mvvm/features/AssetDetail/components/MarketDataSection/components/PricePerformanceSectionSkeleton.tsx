import React from "react";
import { Skeleton } from "@ledgerhq/lumen-ui-react";

export function PricePerformanceSectionSkeleton() {
  return (
    <div className="flex flex-col gap-8 pt-8" aria-hidden>
      <Skeleton className="w-full" />
      <Skeleton className="w-full" />
      <Skeleton className="h-36 w-full" />
    </div>
  );
}
