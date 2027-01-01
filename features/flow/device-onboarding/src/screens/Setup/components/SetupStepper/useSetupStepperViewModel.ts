import type { SetupStepperProps, SetupStepperViewProps } from "./types";
import { useSetupStepperCopy } from "../../../../copy/useSetupStepperCopy";

export function useSetupStepperViewModel({
  stage,
  checksIdle,
  notGenuine,
  firmwareDeclined,
  firmwareUpToDate,
  productName,
}: SetupStepperProps): SetupStepperViewProps {
  const status = checksIdle ? "none" : stage.indicator;
  const copy = useSetupStepperCopy({
    stage,
    status,
    checksIdle,
    notGenuine,
    firmwareDeclined,
    firmwareUpToDate,
    productName,
  });

  return {
    stageKind: stage.kind,
    ...(stage.detail ? { stageDetail: stage.detail } : {}),
    label: `${stage.index + 1}/${stage.total}`,
    completedSteps: stage.index,
    totalSteps: stage.total,
    ...copy,
    status,
  };
}
