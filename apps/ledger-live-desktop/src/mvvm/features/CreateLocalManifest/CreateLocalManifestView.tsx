import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "@ledgerhq/lumen-ui-react";
import DappSection from "./components/DappSection";
import DappToggle from "./components/DappToggle";
import FormFieldInput from "./components/FormFieldInput";
import type { CreateLocalManifestViewProps } from "./types";

const CreateLocalManifestView = ({
  trigger,
  isOpen,
  onOpen,
  isDapp,
  fields,
  dappFields,
  networks,
  canSubmit,
  canRemoveNetwork,
  onClose,
  onSubmit,
  onToggleDapp,
  onAddNetwork,
  onRemoveNetwork,
  ...fieldHandlers
}: CreateLocalManifestViewProps) => {
  const { t } = useTranslation();
  const formId = useId();

  return (
    <Dialog open={isOpen} onOpenChange={open => (open ? onOpen() : onClose())} height="fixed">
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent aria-describedby={undefined}>
        <DialogHeader
          title={t("settings.developer.createLocalAppModal.title.create")}
          onClose={onClose}
        />
        <DialogBody>
          <form
            id={formId}
            noValidate
            className="flex flex-col gap-24"
            onSubmit={event => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <DappToggle isDapp={isDapp} onToggleDapp={onToggleDapp} />
            {fields.map(field => (
              <FormFieldInput key={field.path} field={field} {...fieldHandlers} />
            ))}
            {isDapp && (
              <DappSection
                dappFields={dappFields}
                networks={networks}
                canRemoveNetwork={canRemoveNetwork}
                onAddNetwork={onAddNetwork}
                onRemoveNetwork={onRemoveNetwork}
                {...fieldHandlers}
              />
            )}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button
            type="submit"
            form={formId}
            size="md"
            appearance="base"
            isFull
            disabled={!canSubmit}
            data-testid="create-local-manifest"
          >
            {t("settings.developer.createLocalAppModal.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateLocalManifestView;
