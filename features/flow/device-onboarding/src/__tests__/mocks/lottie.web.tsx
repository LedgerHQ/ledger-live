import React from "react";

export function Lottie({ testID }: Readonly<{ testID?: string }>) {
  return <div data-testid={testID ?? "lottie"} />;
}
