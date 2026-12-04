import React, { useId, type FormEvent } from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  IconButton,
  TextInput,
} from "@ledgerhq/lumen-ui-react";
import { Eye, EyeCross } from "@ledgerhq/lumen-ui-react/symbols";
import type { PasswordDialogProps } from "./PasswordDialog.types";

export function PasswordDialog({
  isOpen,
  labels,
  password,
  isRevealed,
  isSubmitting,
  canSubmit,
  onPasswordChange,
  onToggleReveal,
  onSubmit,
  onBack,
  onClose,
  testID = "security-password-dialog",
}: PasswordDialogProps) {
  const formId = useId();

  const handleOpenChange = (open: boolean) => {
    if (!open) onClose();
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[400px] bg-canvas-sheet" data-testid={testID}>
        <DialogHeader
          density="expanded"
          title={labels.title}
          description={labels.description}
          onBack={isSubmitting ? undefined : onBack}
          onClose={isSubmitting ? undefined : onClose}
        />
        <DialogBody className="pt-4">
          <form id={formId} onSubmit={handleSubmit}>
            <TextInput
              autoFocus
              type={isRevealed ? "text" : "password"}
              label={labels.inputLabel}
              value={password}
              onChange={event => onPasswordChange(event.target.value)}
              helperText={labels.error}
              status={labels.error ? "error" : undefined}
              hideClearButton
              autoComplete="off"
              spellCheck={false}
              disabled={isSubmitting}
              data-testid={`${testID}-input`}
              suffix={
                <IconButton
                  appearance="no-background"
                  size="xs"
                  icon={isRevealed ? EyeCross : Eye}
                  aria-label={isRevealed ? labels.hide : labels.reveal}
                  onClick={onToggleReveal}
                  data-testid={`${testID}-reveal`}
                />
              }
            />
          </form>
        </DialogBody>
        <DialogFooter>
          <Button
            appearance="base"
            size="lg"
            isFull
            disabled={!canSubmit}
            loading={isSubmitting}
            onClick={() => void onSubmit()}
            data-testid={`${testID}-submit`}
          >
            {labels.submit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
