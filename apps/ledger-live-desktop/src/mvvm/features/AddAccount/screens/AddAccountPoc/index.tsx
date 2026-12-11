import React from "react";
import { AddAccountMount } from "./AddAccountMount";
import { AddAccountPocView } from "./AddAccountPocView";
import { useAddAccountPocViewModel } from "./useAddAccountPocViewModel";

export function AddAccountPocScreen() {
  const model = useAddAccountPocViewModel();
  return (
    <AddAccountPocView
      {...model.view}
      flow={
        model.currency ? (
          <AddAccountMount
            key={model.currency.id}
            currency={model.currency}
            onComplete={model.onComplete}
            onCancel={model.onCancel}
          />
        ) : null
      }
    />
  );
}
