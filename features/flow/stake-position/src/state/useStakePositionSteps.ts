import { useReducer } from "react";
import {
  INITIAL_STAKE_POSITION_STEP,
  stakePositionStepReducer,
  type StakePositionStep,
  type StakePositionStepEvent,
} from "./stakePositionStepReducer";

type StakePositionSteps = [StakePositionStep, (event: StakePositionStepEvent) => void];

export function useStakePositionSteps(): StakePositionSteps {
  return useReducer(stakePositionStepReducer, INITIAL_STAKE_POSITION_STEP);
}
