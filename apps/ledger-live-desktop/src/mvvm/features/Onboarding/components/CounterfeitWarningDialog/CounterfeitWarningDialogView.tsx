import React from "react";
import { Trans } from "react-i18next";
import { Dialog, DialogBody, DialogContent, DialogHeader, Link } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { DialogBackgroundToneProvider } from "@shared/ui-info-state/web";
import type { CounterfeitWarningDialogViewProps } from "./useCounterfeitWarningDialogViewModel";

type BodyLinkProps = Readonly<{
  children?: React.ReactNode;
  onClick: () => void;
}>;

const BodyLink = ({ children, onClick }: BodyLinkProps) => (
  <Link appearance="inherit" size="inherit" underline onClick={onClick}>
    {children}
  </Link>
);

const CounterfeitWarningDialogView = ({
  open,
  title,
  primaryCtaLabel,
  secondaryCtaLabel,
  onProceed,
  onLearnMore,
  onLedgerComLink,
  onResellerLink,
  onDismiss,
}: CounterfeitWarningDialogViewProps) => {
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      onDismiss();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} height="fit">
      <DialogContent aria-describedby={undefined} data-testid="counterfeit-warning-dialog">
        <DialogBackgroundToneProvider>
          <DialogHeader density="compact" onClose={onDismiss} />
          <DialogBody>
            <InfoState
              preset="info"
              size="hug"
              title={title}
              description={
                <Trans
                  i18nKey="onboarding.counterfeitWarning.body"
                  components={{
                    ledgerCom: <BodyLink onClick={onLedgerComLink} />,
                    resellerLink: <BodyLink onClick={onResellerLink} />,
                  }}
                />
              }
              primaryCta={{
                label: primaryCtaLabel,
                onPress: onProceed,
                testID: "counterfeit-warning-continue-button",
              }}
              secondaryCta={{ label: secondaryCtaLabel, onPress: onLearnMore }}
              testID="counterfeit-warning-info-state"
            />
          </DialogBody>
        </DialogBackgroundToneProvider>
      </DialogContent>
    </Dialog>
  );
};

export default CounterfeitWarningDialogView;
