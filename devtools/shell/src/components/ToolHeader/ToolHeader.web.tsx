import {
  NavBar,
  NavBarBackButton,
  NavBarDescription,
  NavBarLeading,
  NavBarTitle,
  NavBarTrailing,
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
    <NavBar data-testid="devtools-tool-header" className="shrink-0">
      <NavBarLeading>
        <NavBarBackButton onClick={onBack} aria-label={backLabel} />
        <NavBarTitle as="h1" className="shrink-0">
          {tool.label}
        </NavBarTitle>
        {tool.desc && <NavBarDescription>{tool.desc}</NavBarDescription>}
      </NavBarLeading>
      <NavBarTrailing>
        <ToolTags kind={tool.kind} className="shrink-0" />
      </NavBarTrailing>
    </NavBar>
  );
}
