import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  Switch,
  Button,
} from "@ledgerhq/lumen-ui-react";
import { FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import type { FeatureId, Features } from "@shared/feature-flags";
import type { FlagDisplayState } from "../../types";
import { FlagJsonEditor } from "../flagJsonEditor/flagJsonEditor";
import { listFlagParams } from "../flagParamsList/flagParams";
import { useJsonEditor } from "../../hooks";

export interface FlagDetailsDialogProps {
  readonly setOverride: <T extends FeatureId>(key: T, value: Features[T] | undefined) => void;
  readonly display: FlagDisplayState;
  readonly onClose: () => void;
  readonly clearOverride: (key: FeatureId) => void;
}

export function FlagDetailsDialog({
  setOverride,
  display,
  onClose,
  clearOverride,
}: FlagDetailsDialogProps) {
  const {
    overrideWithJson,
    currentJsonFlag,
    setCurrentJsonFlag,
    isJsonValid,
    applyDisabled,
    diffJson,
    diffBaseline,
    setDiffBaseline,
    resetJson,
    toggleFeatureFlag,
  } = useJsonEditor({
    id: display.id,
    resolved: display.resolved,
    setOverride,
  });

  const handleRestore = () => {
    clearOverride(display.id);
    resetJson();
  };

  return (
    <Dialog open onOpenChange={next => !next && onClose()}>
      <DialogContent className="w-[600px]">
        <DialogHeader title={display.id} description="Feature Flags" onClose={onClose} />
        <DialogBody className="flex flex-col gap-16">
          <div className="flex items-center justify-between gap-16 rounded-md bg-muted px-16 py-12">
            <div className="flex flex-col">
              <span className="body-2-semi-bold text-base">
                {display.resolved.enabled ? "Enabled" : "Disabled"}
              </span>
              <span className="body-4 text-muted">Local Override takes priority</span>
            </div>
            <div className="flex items-center gap-12">
              {display.isOverridden && (
                <Button appearance="gray" size="sm" onClick={handleRestore}>
                  Restore
                </Button>
              )}
              <Switch selected={display.resolved.enabled} onChange={toggleFeatureFlag} />
            </div>
          </div>
          <FlagJsonEditor
            value={currentJsonFlag}
            onChange={setCurrentJsonFlag}
            isValidJson={isJsonValid}
            diffJson={diffJson}
            diffBaseline={diffBaseline}
            setDiffBaseline={setDiffBaseline}
            params={listFlagParams(display.resolved, FEATURE_FLAGS_DEFAULTS[display.id])}
          />
        </DialogBody>
        <DialogFooter className="flex justify-between items-center bg-canvas-sheet">
          <Button appearance="no-background" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => overrideWithJson()} disabled={applyDisabled}>
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
