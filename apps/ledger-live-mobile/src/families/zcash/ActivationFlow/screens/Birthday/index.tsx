import React from "react";
import { BirthdayView } from "./BirthdayView";
import { useBirthdayViewModel, type BirthdayProps } from "./useBirthdayViewModel";

export default function Birthday(props: BirthdayProps) {
  return <BirthdayView {...useBirthdayViewModel(props)} />;
}
