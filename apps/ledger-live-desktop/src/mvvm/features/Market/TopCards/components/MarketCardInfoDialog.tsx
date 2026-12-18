import React, { ReactNode, useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogHeader,
  DialogFooter,
  DialogContent,
  DialogBody,
  Button,
} from "@ledgerhq/lumen-ui-react";

type MarketCardInfoDialogProps = {
  children: ReactNode;
  title: string;
  content: string;
  disclaimer: string;
  ctaLabel: string;
  contentTestId: string;
  ctaTestId: string;
};

export const MarketCardInfoDialog = ({
  children,
  title,
  content,
  disclaimer,
  ctaLabel,
  contentTestId,
  ctaTestId,
}: MarketCardInfoDialogProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent data-testid={contentTestId}>
        <DialogHeader density="expanded" title={title} onClose={() => setOpen(false)} />
        <DialogBody className="flex flex-col gap-24">
          <p className="body-1 text-base">{content}</p>
          <p className="body-4 text-muted">{disclaimer}</p>
        </DialogBody>
        <DialogFooter className="justify-center">
          <Button
            className="w-full"
            appearance="base"
            size="lg"
            onClick={() => setOpen(false)}
            data-testid={ctaTestId}
          >
            {ctaLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
