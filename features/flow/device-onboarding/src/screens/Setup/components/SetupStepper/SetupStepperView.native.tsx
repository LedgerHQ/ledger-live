import React from "react";
import {
  Box,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Spinner,
  Stepper,
  useTheme,
} from "@ledgerhq/lumen-ui-rnative";
import { CheckmarkCircleFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { setupStepperTestIds, stageDescriptionTestId, stageTitleTestId } from "../../../../testIds";
import { setupCardBackground } from "../../../../logic/setupCardColors";
import type { SetupIndicator } from "../../../../logic/toSetupStage";
import type { SetupStepperViewProps } from "./types";

function StageStatus({ status }: Readonly<{ status: SetupIndicator }>) {
  if (status === "loading") return <Spinner size={20} testID={setupStepperTestIds.stageLoading} />;
  if (status === "success") {
    return (
      <CheckmarkCircleFill size={20} color="success" testID={setupStepperTestIds.stageSuccess} />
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
  const { colorScheme } = useTheme();
  return (
    <Box
      testID={setupStepperTestIds.stepper}
      lx={{
        width: "full",
        overflow: "hidden",
        borderRadius: "lg",
      }}
      style={{ backgroundColor: setupCardBackground(colorScheme) }}
    >
      <CardHeader>
        <CardLeading>
          <Stepper currentStep={completedSteps} totalSteps={totalSteps} label={label} />
          <CardContent>
            <CardContentTitle testID={stageTitleTestId(stageKind)}>{title}</CardContentTitle>
            {description ? (
              <CardContentDescription testID={stageDescriptionTestId(stageKind, stageDetail)}>
                {description}
              </CardContentDescription>
            ) : null}
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <StageStatus status={status} />
        </CardTrailing>
      </CardHeader>
    </Box>
  );
}
