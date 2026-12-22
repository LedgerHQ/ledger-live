import type * as ts from "typescript/ast";
import { lineOf } from "./jsx.ts";
import type { LeftInPlaceEntry, LeftInPlaceReason } from "./types.ts";

export type MovedReason = Extract<LeftInPlaceReason, "off-scale" | "percent" | "auto">;

type ActionOf<Reason extends LeftInPlaceReason> = Reason extends MovedReason
  ? "moved-to-style"
  : "kept";

const ACTION_OF_REASON: { readonly [Reason in LeftInPlaceReason]: ActionOf<Reason> } = {
  spread: "kept",
  "styled-wrapper": "kept",
  "style-and-system-prop": "kept",
  color: "kept",
  "unlisted-prop": "kept",
  "non-jsx-reference": "kept",
  "props-type-import": "kept",
  "children-as-items": "kept",
  "name-conflict": "kept",
  "gap-unverified": "kept",
  "off-scale": "moved-to-style",
  percent: "moved-to-style",
  auto: "moved-to-style",
};

export function leftInPlaceEntry(
  sourceFile: ts.SourceFile,
  node: ts.Node,
  component: string,
  prop: string,
  reason: LeftInPlaceReason,
): LeftInPlaceEntry {
  return {
    component,
    prop,
    line: lineOf(sourceFile, node),
    reason,
    action: ACTION_OF_REASON[reason],
  };
}
