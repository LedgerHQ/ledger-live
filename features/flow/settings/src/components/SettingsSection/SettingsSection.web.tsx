import React from "react";
import { SectionHeader, SectionHeaderTitle } from "@ledgerhq/lumen-ui-react";
import type { SettingsSectionProps } from "./SettingsSection.types";

export function SettingsSection({
  title,
  children,
  testID,
  appearance = "surface",
}: SettingsSectionProps) {
  return (
    <section className="flex flex-col gap-8" data-testid={testID}>
      {title ? (
        <SectionHeader>
          <SectionHeaderTitle
            className={appearance === "plain" ? "px-8 heading-5-semi-bold text-base" : undefined}
          >
            {title}
          </SectionHeaderTitle>
        </SectionHeader>
      ) : null}
      <div
        className={
          appearance === "plain"
            ? "flex flex-col gap-8"
            : "flex flex-col gap-8 rounded-lg bg-surface p-8"
        }
      >
        {children}
      </div>
    </section>
  );
}
