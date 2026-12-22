import {
  BottomSheetHeader,
  Switch,
  Box,
  Text,
  Button,
  BottomSheetScrollView,
} from "@ledgerhq/lumen-ui-rnative";
import { FlagJsonEditor } from "../flagJsonEditor/flagJsonEditor";
import { useJsonEditor } from "../../hooks";
import type { FeatureFlagsToolProps, FlagDisplayState } from "../../types";

interface FlagEditorBottomSheetContentProps {
  readonly display: FlagDisplayState;
  readonly setOverride: FeatureFlagsToolProps["setOverride"];
  readonly clearOverride: FeatureFlagsToolProps["clearOverride"];
}

export function FlagEditorBottomSheetContent({
  display,
  setOverride,
  clearOverride,
}: FlagEditorBottomSheetContentProps) {
  const {
    currentJsonFlag,
    setCurrentJsonFlag,
    isJsonValid,
    diffJson,
    diffBaseline,
    setDiffBaseline,
    toggleFeatureFlag,
    overrideWithJson,
    applyDisabled,
    resetJson,
  } = useJsonEditor({ id: display.id, resolved: display.resolved, setOverride });

  return (
    <>
      <BottomSheetHeader title={display.id} />
      <BottomSheetScrollView
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Box lx={{ gap: "s16", padding: "s16" }}>
          <Box
            lx={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "muted",
              borderRadius: "md",
              paddingHorizontal: "s16",
              paddingVertical: "s12",
              gap: "s12",
            }}
          >
            <Box lx={{ flexShrink: 1 }}>
              <Text typography="body2SemiBold" lx={{ color: "base" }}>
                {display.resolved.enabled ? "Enabled" : "Disabled"}
              </Text>
              <Text typography="body4" lx={{ color: "muted" }}>
                Local Override takes priority
              </Text>
            </Box>
            <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
              <Button
                appearance="gray"
                size="sm"
                onPress={() => {
                  resetJson();
                  clearOverride(display.id);
                }}
                disabled={!display.isOverridden}
              >
                Restore
              </Button>
              <Switch checked={display.resolved.enabled} onCheckedChange={toggleFeatureFlag} />
            </Box>
          </Box>
          <FlagJsonEditor
            value={currentJsonFlag}
            onChange={setCurrentJsonFlag}
            isValidJson={isJsonValid}
            diffJson={diffJson}
            diffBaseline={diffBaseline}
            setDiffBaseline={setDiffBaseline}
          />
          <Button onPress={overrideWithJson} disabled={applyDisabled}>
            Apply
          </Button>
        </Box>
      </BottomSheetScrollView>
    </>
  );
}
