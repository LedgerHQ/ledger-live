import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import ContentCardsLocation from "LLD/features/DynamicContent/components/ContentCardsLocation";
import { LocationContentCard } from "~/types/dynamicContent";
import type { TextFieldViewProps } from "../../BrazeToolsDialog.types";
import { TextFieldList } from "../TextFieldList";

export type HardwareCarouselBuilderViewProps = Readonly<{
  description: string;
  containerSection: Readonly<{ title: string; fields: readonly TextFieldViewProps[] }>;
  cardSection: Readonly<{ title: string; fields: readonly TextFieldViewProps[] }>;
  actions: readonly Readonly<{
    id: string;
    label: string;
    appearance: "accent" | "gray" | "red";
    onPress: () => void;
  }>[];
  previewTitle: string;
}>;

export function HardwareCarouselBuilderView({
  description,
  containerSection,
  cardSection,
  actions,
  previewTitle,
}: HardwareCarouselBuilderViewProps) {
  return (
    <div className="flex flex-col gap-16">
      <p className="body-2 text-muted">{description}</p>

      <h4 className="body-2-semi-bold mt-8 text-base">{containerSection.title}</h4>
      <TextFieldList fields={containerSection.fields} />

      <h4 className="body-2-semi-bold mt-8 text-base">{cardSection.title}</h4>
      <TextFieldList fields={cardSection.fields} />

      <div className="flex flex-wrap gap-12">
        {actions.map(({ id, label, appearance, onPress }) => (
          <Button key={id} size="sm" appearance={appearance} onClick={onPress}>
            {label}
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-12 border-t border-muted pt-8">
        <h4 className="body-1-semi-bold text-base">{previewTitle}</h4>
        <ContentCardsLocation locationId={LocationContentCard.Portfolio} />
      </div>
    </div>
  );
}
