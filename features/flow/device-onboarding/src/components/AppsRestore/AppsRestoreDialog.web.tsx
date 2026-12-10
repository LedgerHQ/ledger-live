import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { useAppsRestoreCopy } from "../../copy/useAppsRestoreCopy";
import { ChecksDialog } from "../ChecksDrawers/ChecksDialog";
import type { AppsRestoreDialogProps } from "./types";

/**
 * The apps of the device restored after its OS update. It cannot be dismissed: the restore runs
 * until it succeeds, fails, or the user cancels it while listing.
 */
export function AppsRestoreDialog({
  isOpen,
  suspended,
  productName,
  apps,
  isLocked,
  error,
  onRetry,
  onCancel,
}: AppsRestoreDialogProps) {
  const copy = useAppsRestoreCopy(productName);

  if (isLocked) {
    return (
      <ChecksDialog
        isOpen={isOpen}
        suspended={suspended}
        ariaLabel={copy.lockedTitle}
        testID="apps-restore-dialog"
        hideHeader
      >
        <Message title={copy.lockedTitle} description={copy.lockedDescription} />
        <Button size="lg" appearance="accent" className="mt-24 w-full" onClick={onRetry}>
          {copy.lockedCta}
        </Button>
        {onCancel ? (
          <Button size="lg" appearance="base" className="mt-8 w-full" onClick={onCancel}>
            {copy.failedCancelCta}
          </Button>
        ) : null}
      </ChecksDialog>
    );
  }

  if (error) {
    return (
      <ChecksDialog
        isOpen={isOpen}
        suspended={suspended}
        ariaLabel={copy.failedTitle}
        testID="apps-restore-dialog"
        hideHeader
      >
        <Message title={copy.failedTitle} description={copy.failedDescription} />
        <Button size="lg" appearance="accent" className="mt-24 w-full" onClick={onRetry}>
          {copy.failedRetryCta}
        </Button>
        {onCancel ? (
          <Button size="lg" appearance="base" className="mt-8 w-full" onClick={onCancel}>
            {copy.failedCancelCta}
          </Button>
        ) : null}
      </ChecksDialog>
    );
  }

  return (
    <ChecksDialog
      isOpen={isOpen}
      suspended={suspended}
      ariaLabel={copy.title}
      testID="apps-restore-dialog"
      hideHeader
    >
      <Message title={copy.title} description={copy.description} />
      <ul className="mt-16 flex flex-col gap-8" data-testid="apps-restore-list">
        {apps.map(app => (
          <li key={app.name} data-state={app.state} className="flex flex-col">
            <span className="body-2 text-base">{copy.appName(app.name)}</span>
            <span className="body-3 text-muted">
              {app.state === "skipped" ? copy.skipped : copy.stateLabel[app.state]}
            </span>
          </li>
        ))}
      </ul>
    </ChecksDialog>
  );
}

function Message({ title, description }: Readonly<{ title: string; description: string }>) {
  return (
    <div className="flex flex-col items-center gap-8 text-center">
      <h2 className="heading-4-semi-bold text-base">{title}</h2>
      <p className="body-2 text-muted">{description}</p>
    </div>
  );
}
