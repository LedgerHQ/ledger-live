import {
  InteractiveIcon,
  ListItem,
  ListItemContent,
  ListItemContentRow,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Switch,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { ChevronRight, RefreshBack } from "@ledgerhq/lumen-ui-react/symbols";
import type { FeatureFlagsToolProps, FlagDisplayState } from "../../types";
import { FlagEnableIndicator } from "../flagEnableIndicator/FlagEnableIndicator";

interface FlagRowProps {
  readonly display: FlagDisplayState;
  readonly setOverride: FeatureFlagsToolProps["setOverride"];
  readonly clearOverride: FeatureFlagsToolProps["clearOverride"];
  readonly onSelect: () => void;
}

export function FlagRow({ display, setOverride, clearOverride, onSelect }: FlagRowProps) {
  const { id, resolved, isOverridden } = display;
  return (
    <ListItem density="compact" onClick={onSelect}>
      <ListItemLeading>
        <div className="max-sm:hidden">
          <FlagEnableIndicator enabled={resolved.enabled} />
        </div>
        <ListItemContent>
          <ListItemContentRow>
            <ListItemTitle className="font-mono">{id}</ListItemTitle>
            {isOverridden && <Tag size="sm" appearance="accent-subtle" label="Overridden" />}
          </ListItemContentRow>
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing>
        <div className="flex items-center gap-12">
          {isOverridden && (
            <InteractiveIcon
              iconType="stroked"
              size={20}
              icon={RefreshBack}
              aria-label="Reset override"
              onKeyDown={e => e.stopPropagation()}
              onClick={e => {
                e.stopPropagation();
                clearOverride(id);
              }}
            />
          )}
          <Switch
            selected={resolved.enabled}
            onKeyDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
            onChange={selected => setOverride(id, { ...resolved, enabled: selected })}
          />
          <ChevronRight size={20} className="text-muted" />
        </div>
      </ListItemTrailing>
    </ListItem>
  );
}
