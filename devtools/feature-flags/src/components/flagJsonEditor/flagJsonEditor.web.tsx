import { Divider, Button } from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { useState } from "react";
import type { ReactNode } from "react";
import { DiffLine } from "../../utils";
import { FlagDiffView } from "../flagDiffView/FlagDiffView";
import { FlagParamsList } from "../flagParamsList/FlagParamsList";
import type { FlagParam } from "../flagParamsList/flagParams";
import type { DiffBaseline } from "../../hooks";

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

function TabButton({
  selected,
  onClick,
  children,
}: Readonly<{ selected: boolean; onClick: () => void; children: ReactNode }>) {
  return (
    <Button
      appearance="no-background"
      size="sm"
      aria-pressed={selected}
      className={cn({ "bg-active-subtle": selected })}
      onClick={onClick}
    >
      {children}
    </Button>
  );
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
  return (
    <div className="bg-canvas-muted rounded-md">
      <div className="flex items-center gap-8 p-8 bg-canvas">
        {hasParams && (
          <TabButton selected={tab === "params"} onClick={() => setTab("params")}>
            Params
          </TabButton>
        )}
        <TabButton selected={tab === "json"} onClick={() => setTab("json")}>
          JSON Editor
        </TabButton>
        <TabButton selected={tab === "diff"} onClick={() => setTab("diff")}>
          Review Changes
        </TabButton>
      </div>
      <Divider />
      {tab === "params" && <FlagParamsList params={params} />}
      {tab === "json" && (
        <textarea
          className={cn(
            "block bg-canvas-muted body-3 text-base w-full font-mono rounded-md outline-none min-h-[200px] p-8 overflow-hidden resize-none [field-sizing:content]",
            {
              "border-2 border-error": !isValidJson,
            },
          )}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      )}
      {tab === "diff" && (
        <>
          <FlagDiffView diff={diffJson} />
          <Divider />
          <div className="flex items-center gap-8 p-8 bg-canvas">
            <span className="body-3 text-muted">Compare with:</span>
            <Button
              appearance="no-background"
              size="sm"
              className={cn({ "bg-active-subtle": diffBaseline === "default" })}
              onClick={() => setDiffBaseline("default")}
            >
              Defaults
            </Button>
            <Button
              appearance="no-background"
              size="sm"
              className={cn({ "bg-active-subtle": diffBaseline === "resolved" })}
              onClick={() => setDiffBaseline("resolved")}
            >
              Resolved
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
