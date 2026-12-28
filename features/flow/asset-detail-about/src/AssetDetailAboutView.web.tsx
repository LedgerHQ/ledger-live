import React from "react";
import { Button, Subheader, SubheaderRow, SubheaderTitle } from "@ledgerhq/lumen-ui-react";
import { Globe } from "@ledgerhq/lumen-ui-react/symbols";
import type { AssetDetailAboutViewProps } from "./AssetDetailAboutView.types";

export function AssetDetailAboutView({
  title,
  description,
  toggleLabel,
  links,
  onToggleDescription,
  onOpenLink,
}: AssetDetailAboutViewProps) {
  if (!description && links.length === 0) return null;

  return (
    <section className="flex flex-col gap-16" data-testid="asset-detail-about">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{title}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      {description ? (
        <p className="body-3 whitespace-pre-line text-muted">
          {`${description} `}
          {toggleLabel ? (
            <button
              type="button"
              className="body-3 cursor-pointer text-active"
              onClick={onToggleDescription}
            >
              {toggleLabel}
            </button>
          ) : null}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-8">
        {links.map(link => (
          <Button
            key={link.id}
            appearance="transparent"
            size="sm"
            icon={Globe}
            onClick={() => onOpenLink(link.id, link.url)}
            data-testid={`asset-detail-about-link-${link.id}`}
          >
            {link.label}
          </Button>
        ))}
      </div>
    </section>
  );
}
