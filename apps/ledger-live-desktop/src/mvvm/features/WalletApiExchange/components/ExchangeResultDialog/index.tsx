import React, { useId } from "react";
import { Trans, useTranslation } from "react-i18next";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Link,
  Spot,
} from "@ledgerhq/lumen-ui-react";
import { CheckmarkCircleFill, ExternalLink } from "@ledgerhq/lumen-ui-react/symbols";
import { TrackScreen } from "@shared/analytics-react";
import { CopyIconButton } from "LLD/features/SwapTransactionStatusDialog/components/Details/CopyIconButton";
import {
  type ExchangeResultDialogProps,
  useExchangeResultDialogViewModel,
} from "./useExchangeResultDialogViewModel";

export function ExchangeResultDialog(props: ExchangeResultDialogProps) {
  const viewModel = useExchangeResultDialogViewModel(props);
  return <ExchangeResultDialogView {...viewModel} />;
}

type ViewProps = ReturnType<typeof useExchangeResultDialogViewModel>;

function ExchangeResultDialogView({
  title,
  description,
  tracking,
  swap,
  onClose,
}: Readonly<ViewProps>) {
  const { t } = useTranslation();
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Dialog open height="fit" onOpenChange={open => !open && onClose()}>
      <DialogContent
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCloseAutoFocus={event => event.preventDefault()}
      >
        <TrackScreen {...tracking} />
        <DialogHeader density="compact" onClose={onClose} />
        <DialogBody className="flex flex-col items-center gap-24 text-center">
          <Spot appearance="success" icon={CheckmarkCircleFill} size={72} />
          <div className="flex flex-col gap-12">
            <h2
              id={titleId}
              className="heading-3-semi-bold text-base"
              data-testid={swap && "swap-completed-message"}
            >
              {title}
            </h2>
            <p
              id={descriptionId}
              className="body-2 text-muted"
              data-testid={swap && "swap-completed-description"}
            >
              {description}
            </p>
          </div>
          {swap && <SwapDetails {...swap} />}
        </DialogBody>
        {swap && (
          <DialogFooter>
            <Button appearance="base" size="lg" isFull onClick={swap.onViewDetails}>
              {t("swap2.exchangeDrawer.completed.seeDetails")}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SwapDetails({
  swapId,
  providerName,
  onFeedback,
  onSupport,
}: Readonly<NonNullable<ViewProps["swap"]>>) {
  const { t } = useTranslation();
  return (
    <>
      <div className="flex max-w-full items-center gap-8 rounded-sm bg-muted px-12 py-8">
        <span className="truncate select-text body-2-semi-bold text-base" data-testid="swap-id">
          #{swapId}
        </span>
        <CopyIconButton text={swapId} />
      </div>
      <Link appearance="base" size="sm" underline asChild>
        <button type="button" onClick={onFeedback} data-testid="share-your-feedback-link">
          {t("swap2.exchangeDrawer.completed.tellAboutYourExperience")}
          <ExternalLink size={16} />
        </button>
      </Link>
      <p className="body-3 text-muted">
        <Trans
          i18nKey="swap2.exchangeDrawer.completed.disclaimer"
          values={{ provider: providerName }}
        >
          <ProviderSupport onClick={onSupport}>
            <span>{providerName}</span>
          </ProviderSupport>
        </Trans>
      </p>
    </>
  );
}

function ProviderSupport({ onClick, children }: React.PropsWithChildren<{ onClick?: () => void }>) {
  if (!onClick) return <>{children}</>;
  return (
    <Link appearance="inherit" size="inherit" underline asChild>
      <button type="button" onClick={onClick}>
        {children}
      </button>
    </Link>
  );
}
