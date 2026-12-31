import { Divider, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import type { DiffLine } from "../../utils";
import type { DiffBaseline } from "../../hooks";
import { FlagDiffView } from "../flagDiffView/FlagDiffView";

export interface DiffReviewTabProps {
  readonly diffJson: DiffLine[];
  readonly diffBaseline: DiffBaseline;
  readonly setDiffBaseline: (baseline: DiffBaseline) => void;
}

export function DiffReviewTab({ diffJson, diffBaseline, setDiffBaseline }: DiffReviewTabProps) {
  return (
    <>
      <div className="scrollbar-custom max-h-[180px] overflow-y-auto">
        <FlagDiffView diff={diffJson} />
      </div>
      <Divider />
      <div className="flex shrink-0 items-center justify-between gap-8 px-12 py-8">
        <span className="body-3 text-muted">Compare with</span>
        <SegmentedControl
          selectedValue={diffBaseline}
          onSelectedChange={next => setDiffBaseline(next as DiffBaseline)}
          tabLayout="fit"
        >
          <SegmentedControlButton value="default">Defaults</SegmentedControlButton>
          <SegmentedControlButton value="resolved">Resolved</SegmentedControlButton>
        </SegmentedControl>
      </div>
    </>
  );
}
