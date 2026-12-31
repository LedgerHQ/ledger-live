import {
  Switch,
  Box,
  ListItem,
  ListItemLeading,
  ListItemContent,
  ListItemContentRow,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import { memo, useCallback } from "react";
import type { FeatureId } from "@shared/feature-flags";
import {
  useFeatureFlagsToolActions,
  useFeatureFlagsToolState,
  useFlagSelectionActions,
} from "../../context";
import { FlagEnableIndicator } from "../flagEnableIndicator/FlagEnableIndicator";

export interface FlagRowProps {
  readonly id: FeatureId;
}

function FlagRowComponent({ id }: FlagRowProps) {
  const { getFlagDisplayState } = useFeatureFlagsToolState();
  const { setOverride } = useFeatureFlagsToolActions();
  const { openFlag } = useFlagSelectionActions();
  const { resolved, isOverridden } = getFlagDisplayState(id);
  const handleSwitchChange = useCallback(
    (newValue: boolean) => {
      setOverride(id, { ...resolved, enabled: newValue });
    },
    [id, resolved, setOverride],
  );
  const handleRowPress = useCallback(() => {
    openFlag(id);
  }, [id, openFlag]);

  return (
    <ListItem density="expanded" onPress={handleRowPress}>
      <ListItemLeading>
        <FlagEnableIndicator enabled={resolved.enabled} />
        <ListItemContent>
          <ListItemContentRow>
            <ListItemTitle>{id}</ListItemTitle>
            {isOverridden && <Tag size="sm" appearance="accent-subtle" label="Overridden" />}
          </ListItemContentRow>
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Switch checked={resolved.enabled} onCheckedChange={handleSwitchChange} />
          <ChevronRight size={20} color="muted" />
        </Box>
      </ListItemTrailing>
    </ListItem>
  );
}

export const FlagRow = memo(FlagRowComponent);
