import React from "react";
import type { CatalogueFrameProps } from "./CatalogueFrames.types";

export function OptionsFrame({ children }: Pick<CatalogueFrameProps, "children">) {
  return <div className="flex flex-col gap-8 self-stretch">{children}</div>;
}

export function IconGridFrame({ children, label, testID }: CatalogueFrameProps) {
  return (
    <fieldset
      aria-label={label}
      className="flex min-w-0 flex-col gap-24 self-stretch p-12"
      data-testid={testID}
    >
      {children}
    </fieldset>
  );
}

export function IconRowFrame({ children }: Pick<CatalogueFrameProps, "children">) {
  return <div className="flex flex-row justify-between">{children}</div>;
}

export function ColorSwatchesFrame({ children, label, testID }: CatalogueFrameProps) {
  return (
    <fieldset
      aria-label={label}
      className="flex min-w-0 flex-row items-center justify-between self-stretch rounded-full bg-muted px-12 py-10"
      data-testid={testID}
    >
      {children}
    </fieldset>
  );
}
