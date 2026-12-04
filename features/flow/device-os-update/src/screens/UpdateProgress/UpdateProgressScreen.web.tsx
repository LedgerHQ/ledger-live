import React from "react";
import { Banner } from "@ledgerhq/lumen-ui-react";
import { Trans, useTranslation } from "@shared/i18n";
import { useDialogTitleId } from "@shared/ui-info-state/web";
import { ProgressBar } from "./components/ProgressBar";

const MIN_UPDATE_COUNT_TO_SHOW_INDEX = 2;

type UpdateProgressScreenProps = Readonly<{
  productName: string;
  progress: number;
  isRestoring: boolean;
  update?: Readonly<{ index: number; count: number }>;
  initialProgress?: number;
  progressAnimationMs?: number;
  onProgressAnimationEnd?: () => void;
}>;

export function UpdateProgressScreen({
  productName,
  progress,
  isRestoring,
  update,
  initialProgress,
  progressAnimationMs,
  onProgressAnimationEnd,
}: UpdateProgressScreenProps) {
  const { t } = useTranslation();
  const updateCount =
    !isRestoring && update && update.count >= MIN_UPDATE_COUNT_TO_SHOW_INDEX
      ? update.count
      : undefined;
  const titleId = useDialogTitleId();
  const hasHeading = isRestoring || updateCount !== undefined;

  return (
    <div className="flex flex-col gap-24" data-testid="os-update-progress-screen">
      <div className="flex flex-col items-center gap-40 py-24">
        <ProgressBar
          progress={progress}
          initialProgress={initialProgress}
          animationMs={progressAnimationMs}
          onAnimationEnd={onProgressAnimationEnd}
          labelledBy={titleId}
          testID="os-update-progress-bar"
        />
        <div className="flex flex-col items-center gap-8 text-center">
          {isRestoring ? (
            <h3 id={titleId} className="heading-5-semi-bold text-base">
              <Trans i18nKey="osUpdates.progress.restoringTitle" />
            </h3>
          ) : null}
          {update && updateCount ? (
            <h3 id={titleId} className="heading-5-semi-bold text-base">
              <Trans
                i18nKey="osUpdates.progress.updatingTitle"
                values={{ index: update.index, count: updateCount }}
              />
            </h3>
          ) : null}
          <p
            id={hasHeading ? undefined : titleId}
            className="body-2 whitespace-pre-line text-muted"
          >
            <Trans
              i18nKey={
                isRestoring
                  ? "osUpdates.progress.restoringDescription"
                  : "osUpdates.progress.updatingDescription"
              }
              values={{ productName }}
            />
          </p>
        </div>
      </div>
      {updateCount ? (
        <Banner
          appearance="info"
          title={t("osUpdates.progress.whyUpdatesTitle", { count: updateCount })}
          description={t("osUpdates.progress.whyUpdatesDescription")}
          data-testid="os-update-why-updates-banner"
        />
      ) : null}
      {isRestoring ? (
        <p className="body-3 text-center text-muted">
          <Trans i18nKey="osUpdates.progress.stayOnScreen" />
        </p>
      ) : null}
    </div>
  );
}
