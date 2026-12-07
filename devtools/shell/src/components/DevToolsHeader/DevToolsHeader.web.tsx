import {
  NavBarBackButton,
  Subheader,
  SubheaderCount,
  SubheaderInfo,
  SubheaderRow,
  SubheaderTitle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-react";

export const INTERNAL_TOOLS_WARNING = "Internal tools. Changes here affect only this install.";

type DevToolsHeaderProps = Readonly<{
  onBack?: () => void;
  toolCount: number;
}>;

function InternalToolsInfo() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <SubheaderInfo aria-label={INTERNAL_TOOLS_WARNING} />
      </TooltipTrigger>
      <TooltipContent side="bottom">{INTERNAL_TOOLS_WARNING}</TooltipContent>
    </Tooltip>
  );
}

export function DevToolsHeader({ onBack, toolCount }: DevToolsHeaderProps) {
  return (
    <Subheader data-testid="devtools-header" className="shrink-0">
      <SubheaderRow>
        {onBack && <NavBarBackButton onClick={onBack} aria-label="Back" />}
        <SubheaderTitle as="h1">DevTools</SubheaderTitle>
        <SubheaderCount value={toolCount} />
        <InternalToolsInfo />
      </SubheaderRow>
    </Subheader>
  );
}
