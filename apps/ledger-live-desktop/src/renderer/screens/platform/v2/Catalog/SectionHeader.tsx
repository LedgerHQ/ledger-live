import React, { PropsWithChildren } from "react";
import type { ComponentType, ReactElement } from "react";

export function SectionHeader({
  children,
  icon: IconLeft,
  renderRight,
}: PropsWithChildren<{
  icon: ComponentType<{ size?: 24 }>;
  renderRight?: () => ReactElement;
}>) {
  return (
    <div className="my-4 flex items-center">
      <div className="flex flex-1 items-center gap-8 text-base">
        <IconLeft size={24} />
        <h3 className="heading-4-semi-bold">{children}</h3>
      </div>
      {renderRight?.()}
    </div>
  );
}
