import {
  Box,
  Divider,
  SegmentedControl,
  SegmentedControlButton,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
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
      <FlagDiffView diff={diffJson} />
      <Divider />
      <Box
        lx={{
          gap: "s8",
          paddingHorizontal: "s12",
          paddingVertical: "s8",
        }}
      >
        <Text typography="body3" lx={{ color: "muted" }}>
          Compare with
        </Text>
        <SegmentedControl
          selectedValue={diffBaseline}
          onSelectedChange={next => setDiffBaseline(next as DiffBaseline)}
          tabLayout="fixed"
        >
          <SegmentedControlButton value="default">Defaults</SegmentedControlButton>
          <SegmentedControlButton value="resolved">Resolved</SegmentedControlButton>
        </SegmentedControl>
      </Box>
    </>
  );
}
