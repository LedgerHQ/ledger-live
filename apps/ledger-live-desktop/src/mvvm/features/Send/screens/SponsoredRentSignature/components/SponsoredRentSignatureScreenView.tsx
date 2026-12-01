import React, { type ReactNode } from "react";
import { Trans } from "react-i18next";
import { DialogBody, Link } from "@ledgerhq/lumen-ui-react";

type SponsoredRentSignatureScreenViewProps = Readonly<{
  providerName: string;
  termsUrl: string | null;
  onOpenTerms: () => void;
  children: ReactNode;
}>;

type TermsLinkProps = Readonly<{
  href: string;
  onOpen: () => void;
  children?: ReactNode;
}>;

function TermsLink({ href, onOpen, children }: TermsLinkProps) {
  return (
    <Link
      appearance="accent"
      size="sm"
      href={href}
      onClick={e => {
        e.preventDefault();
        onOpen();
      }}
      data-testid="send-sponsored-rent-signature-terms-link"
    >
      {children}
    </Link>
  );
}

export function SponsoredRentSignatureScreenView({
  providerName,
  termsUrl,
  onOpenTerms,
  children,
}: SponsoredRentSignatureScreenViewProps) {
  return (
    <DialogBody className="gap-8 -mt-12 pt-2" data-testid="send-sponsored-rent-signature">
      {children}
      {termsUrl ? (
        <p
          className="m-0 body-3 text-muted text-center"
          data-testid="send-sponsored-rent-signature-terms"
        >
          <Trans
            i18nKey="newSendFlow.sponsoredRentSignature.terms"
            values={{ provider: providerName }}
            components={[<TermsLink key="terms" href={termsUrl} onOpen={onOpenTerms} />]}
          />
        </p>
      ) : null}
    </DialogBody>
  );
}
