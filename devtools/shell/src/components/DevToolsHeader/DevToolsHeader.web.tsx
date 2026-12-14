import {
  NavBarBackButton,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";

type DevToolsHeaderProps = Readonly<{
  onBack?: () => void;
}>;

export function DevToolsHeader({ onBack }: DevToolsHeaderProps) {
  return (
    <Subheader data-testid="devtools-header" className="shrink-0">
      <SubheaderRow>
        {onBack && <NavBarBackButton onClick={onBack} aria-label="Back" />}
        <SubheaderTitle as="h1">DevTools</SubheaderTitle>
      </SubheaderRow>
    </Subheader>
  );
}
