import { screen } from "@testing-library/react";

export const isStepDialogOpen = () => screen.queryByTestId("os-update-step-layout") !== null;

export const isStepHeaderHidden = () =>
  screen.getByTestId("os-update-step-layout").outerHTML.includes('class="pt-24"');

export const getProgressValue = () =>
  Number(screen.getByTestId("os-update-progress-bar").getAttribute("value"));
