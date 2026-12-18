import { Keyboard } from "react-native";
import { Box, Divider, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-rnative";
import { useState } from "react";
import type { DiffLine } from "../../utils";
import type { DiffBaseline } from "../../hooks";
import { JsonEditorTab } from "./JsonEditorTab";
import { DiffReviewTab } from "./DiffReviewTab";

type EditorTab = "json" | "diff";

export interface FlagJsonEditorProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly isValidJson: boolean;
  readonly diffJson: DiffLine[];
  readonly diffBaseline: DiffBaseline;
  readonly setDiffBaseline: (baseline: DiffBaseline) => void;
}

export function FlagJsonEditor({
  value,
  onChange,
  isValidJson,
  diffJson,
  diffBaseline,
  setDiffBaseline,
}: FlagJsonEditorProps) {
  const [tab, setTab] = useState<EditorTab>("json");

  return (
    <Box
      lx={{
        backgroundColor: "muted",
        borderRadius: "md",
        overflow: "hidden",
      }}
    >
      <Box lx={{ padding: "s8" }}>
        <SegmentedControl
          selectedValue={tab}
          onSelectedChange={next => {
            Keyboard.dismiss();
            setTab(next as EditorTab);
          }}
        >
          <SegmentedControlButton value="json">JSON Editor</SegmentedControlButton>
          <SegmentedControlButton value="diff">Review Changes</SegmentedControlButton>
        </SegmentedControl>
      </Box>
      <Divider />
      {tab === "json" ? (
        <JsonEditorTab value={value} onChange={onChange} isValidJson={isValidJson} />
      ) : (
        <DiffReviewTab
          diffJson={diffJson}
          diffBaseline={diffBaseline}
          setDiffBaseline={setDiffBaseline}
        />
      )}
    </Box>
  );
}
