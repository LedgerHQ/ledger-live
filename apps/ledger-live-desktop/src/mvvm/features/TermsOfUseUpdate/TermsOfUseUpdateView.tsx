import React, { useId } from "react";
import {
  Button,
  ContentBanner,
  ContentBannerContent,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  Divider,
  Link,
  Spot,
} from "@ledgerhq/lumen-ui-react";
import { ExternalLink, Legal } from "@ledgerhq/lumen-ui-react/symbols";
import type { TermsOfUseUpdateViewProps } from "./useTermsOfUseUpdateViewModel";

export function TermsOfUseUpdateView({
  isOpen,
  labels,
  termsUrl,
  onOpenTerms,
  onAccept,
}: TermsOfUseUpdateViewProps) {
  const titleId = useId();

  if (!isOpen) {
    return null;
  }

  return (
    <Dialog open={isOpen} height="fit">
      <DialogContent
        data-testid="terms-update-popup"
        className="max-h-[90vh] w-480"
        aria-labelledby={titleId}
        aria-describedby={undefined}
        onOpenAutoFocus={event => event.preventDefault()}
        onPointerDownOutside={event => event.preventDefault()}
        onInteractOutside={event => event.preventDefault()}
        onEscapeKeyDown={event => event.preventDefault()}
      >
        <DialogBody className="mb-0 gap-16 pt-24 pb-0">
          <Spot appearance="base" size={56} icon={Legal} className="self-center" />
          <h2 id={titleId} className="heading-3-semi-bold text-center text-base">
            {labels.title}
          </h2>
          <p className="body-2 text-muted">{labels.intro}</p>
          <ul className="flex list-disc flex-col gap-8 ps-20 body-2 text-muted">
            {labels.bulletPoints.map(bulletPoint => (
              <li key={bulletPoint}>{bulletPoint}</li>
            ))}
          </ul>
          <p className="body-2 text-muted">{labels.agreement}</p>
          <ContentBanner>
            <ContentBannerContent>
              <Link
                appearance="accent"
                size="sm"
                icon={ExternalLink}
                href={termsUrl}
                onClick={event => {
                  event.preventDefault();
                  onOpenTerms();
                }}
              >
                {labels.link}
              </Link>
            </ContentBannerContent>
          </ContentBanner>
        </DialogBody>

        <DialogFooter className="flex-col gap-16 pt-16">
          <Divider />
          <Button appearance="base" size="lg" isFull onClick={onAccept}>
            {labels.cta}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
