import React from "react";
import { Skeleton } from "@ledgerhq/lumen-ui-react";

const SKELETON_ROW_COUNT = 3;

export function OperationsSkeleton({
  rowCount = SKELETON_ROW_COUNT,
}: Readonly<{ rowCount?: number }>) {
  return (
    <div className="flex flex-col gap-12" data-testid="history-operations-skeleton" aria-hidden>
      {Array.from({ length: rowCount }, (_, index) => (
        <Skeleton key={index} className="h-[64px] w-full rounded-md" />
      ))}
    </div>
  );
}
