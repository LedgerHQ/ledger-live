import type { SetupIndicator, SetupStage, SetupStageDetail } from "../../../../logic/toSetupStage";

export type SetupStepperProps = Readonly<{
  stage: SetupStage;
  /** The checks wait for the user to start them: the stage shows no progress. */
  checksIdle: boolean;
  /** The paused checks found the device is not genuine. */
  notGenuine: boolean;
  /** The user skipped the OS update: the finished check says the device is not up to date. */
  firmwareDeclined: boolean;
  /** The OS version check confirmed the OS is up to date: a skipped or deferred check says nothing about it. */
  firmwareUpToDate: boolean;
  productName: string;
}>;

export type SetupStepperViewProps = Readonly<{
  stageKind: SetupStage["kind"];
  stageDetail?: SetupStageDetail;
  label: string;
  completedSteps: number;
  totalSteps: number;
  title: string;
  description?: string;
  status: SetupIndicator;
}>;
