import { Divider, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { useState } from "react";
import type { DiffLine } from "../../utils";
import type { DiffBaseline } from "../../hooks";
import { FlagParamsList } from "../flagParamsList/FlagParamsList";
import type { FlagParam } from "../flagParamsList/flagParams";
import { JsonEditorTab } from "./JsonEditorTab";
import { DiffReviewTab } from "./DiffReviewTab";

type EditorTab = "params" | "json" | "diff";

export interface FlagJsonEditorProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly isValidJson: boolean;
  readonly diffJson: DiffLine[];
  readonly diffBaseline: DiffBaseline;
  readonly setDiffBaseline: (baseline: DiffBaseline) => void;
  readonly params: readonly FlagParam[];
}

export function FlagJsonEditor({
  value,
  onChange,
  isValidJson,
  diffJson,
  diffBaseline,
  setDiffBaseline,
  params,
}: FlagJsonEditorProps) {
  const hasParams = params.length > 0;
  const [tab, setTab] = useState<EditorTab>(hasParams ? "params" : "json");
  const showError = tab === "json" && !isValidJson;

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-md border bg-muted transition-colors",
        showError ? "border-error" : "border-transparent",
      )}
    >
      <div className="shrink-0 p-8">
        <SegmentedControl
          className="w-full"
          selectedValue={tab}
          onSelectedChange={next => setTab(next as EditorTab)}
          tabLayout="fixed"
        >
          {hasParams && <SegmentedControlButton value="params">Params</SegmentedControlButton>}
          <SegmentedControlButton value="json">JSON Editor</SegmentedControlButton>
          <SegmentedControlButton value="diff">Review Changes</SegmentedControlButton>
        </SegmentedControl>
      </div>
      <Divider />
      {tab === "params" && (
        <div className="scrollbar-custom max-h-[200px] overflow-y-auto">
          <FlagParamsList params={params} />
        </div>
      )}
      {tab === "json" && (
        <JsonEditorTab value={value} onChange={onChange} isValidJson={isValidJson} />
      )}
      {tab === "diff" && (
        <DiffReviewTab
          diffJson={diffJson}
          diffBaseline={diffBaseline}
          setDiffBaseline={setDiffBaseline}
        />
      )}
    </div>
  );
}
