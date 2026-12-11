import {
  NavBarBackButton,
  Subheader,
  SubheaderDescription,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
import type { Tool } from "@devtools/registry";
import { ToolTags } from "../ToolTags/ToolTags";

type ToolHeaderProps = Readonly<{
  tool: Tool;
  onBack: () => void;
  backLabel: string;
}>;

export function ToolHeader({ tool, onBack, backLabel }: ToolHeaderProps) {
  return (
    <Subheader data-testid="devtools-tool-header" className="shrink-0">
      <SubheaderRow>
        <NavBarBackButton onClick={onBack} aria-label={backLabel} />
        <SubheaderTitle as="h1">{tool.label}</SubheaderTitle>
        <ToolTags kind={tool.kind} className="ms-auto shrink-0" />
      </SubheaderRow>
      {tool.desc && <SubheaderDescription>{tool.desc}</SubheaderDescription>}
    </Subheader>
  );
}
