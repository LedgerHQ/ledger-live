import React from "react";
import {
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Spinner,
  Stepper,
} from "@ledgerhq/lumen-ui-react";
import { CheckmarkCircleFill } from "@ledgerhq/lumen-ui-react/symbols";
import { setupStepperTestIds, stageDescriptionTestId, stageTitleTestId } from "../../../../testIds";
import { SETUP_CARD_CLASS_NAME } from "../../../../logic/setupCardClassNames";
import type { SetupIndicator } from "../../../../logic/toSetupStage";
import type { SetupStepperViewProps } from "./types";

function StageStatus({ status }: Readonly<{ status: SetupIndicator }>) {
  if (status === "loading") {
    return <Spinner size={20} data-testid={setupStepperTestIds.stageLoading} />;
  }
  if (status === "success") {
    return (
      <CheckmarkCircleFill
        size={20}
        className="text-success"
        data-testid={setupStepperTestIds.stageSuccess}
      />
    );
  }
  return null;
}

export function SetupStepperView({
  stageKind,
  stageDetail,
  label,
  completedSteps,
  totalSteps,
  title,
  description,
  status,
}: SetupStepperViewProps) {
  return (
    <Card
      type="info"
      className={`w-full ${SETUP_CARD_CLASS_NAME}`}
      data-testid={setupStepperTestIds.stepper}
    >
      <CardHeader>
        <CardLeading>
          <Stepper currentStep={completedSteps} totalSteps={totalSteps} label={label} />
          <CardContent>
            <CardContentTitle data-testid={stageTitleTestId(stageKind)}>{title}</CardContentTitle>
            {description ? (
              <CardContentDescription data-testid={stageDescriptionTestId(stageKind, stageDetail)}>
                {description}
              </CardContentDescription>
            ) : null}
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <StageStatus status={status} />
        </CardTrailing>
      </CardHeader>
    </Card>
  );
}
