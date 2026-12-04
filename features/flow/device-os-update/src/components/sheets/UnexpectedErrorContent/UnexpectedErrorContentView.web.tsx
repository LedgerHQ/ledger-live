import React from "react";
import { Link } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { Trans } from "@shared/i18n";

type UnexpectedErrorContentViewProps = Readonly<{
  onCancel: () => void;
  onPressSupport: () => void;
}>;

export function UnexpectedErrorContentView({
  onCancel,
  onPressSupport,
}: UnexpectedErrorContentViewProps) {
  return (
    <InfoState
      preset="error"
      size="hug"
      title={<Trans i18nKey="osUpdates.unexpectedError.title" />}
      description={
        <Trans
          i18nKey="osUpdates.unexpectedError.description"
          components={{
            supportLink: (
              <Link
                appearance="base"
                className="body-2 cursor-pointer"
                onClick={onPressSupport}
                data-testid="os-update-unexpected-error-support-link"
              >
                {null}
              </Link>
            ),
          }}
        />
      }
      secondaryCta={{
        label: <Trans i18nKey="osUpdates.actions.cancelOsUpdate" />,
        onPress: onCancel,
      }}
      testID="os-update-unexpected-error"
    />
  );
}
