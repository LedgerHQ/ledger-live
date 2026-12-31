// Convention:
// - errors we throw on our app will use a different error.name per error type
// - an error can have parameters, to use them, just use field of the Error object, that's what we give to `t()`
// - returned value is intentially not styled (is universal). wrap this in whatever you need

import React, { useEffect, useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import logger from "~/renderer/logger";
import Text from "../Text";
import ExternalLink from "../ExternalLink";
import { openURL } from "~/renderer/linking";
import { urls } from "~/config/urls";
import { useErrorLinks } from "./hooks/useErrorLinks";
import { isDmkError, type DmkError } from "@ledgerhq/live-dmk-desktop";
import { ErrorWithAnchorContent } from "./ErrorWithAnchor";
import { getProviderErrorName, ProviderErrorDescription } from "./ProviderErrorDescription";

type Props = {
  error: Error | DmkError | undefined | null;
  field?: "title" | "description" | "list";
  noLink?: boolean;
  fallback?: React.ReactNode;
  dataTestId?: string;
};

type ErrorListProps = {
  translation: object;
};

function ErrorList({ translation }: ErrorListProps) {
  return (
    <>
      {Object.entries(translation).map(([key, str]) =>
        typeof str === "string" ? <li key={key}>{str}</li> : null,
      )}
    </>
  );
}

export function TranslatedError({
  error,
  fallback,
  field = "title",
  noLink,
  dataTestId,
}: Props): React.JSX.Element {
  const { t } = useTranslation();

  const regularError = error instanceof Error ? error : undefined;
  const errorName = regularError?.name;

  const translationKey = useMemo(() => `errors.${errorName}.${field}`, [errorName, field]);

  const links = useErrorLinks(error);

  const args = useMemo(() => {
    if (regularError) {
      return {
        ...regularError,
        message: regularError.message,
        returnObjects: true,
      };
    }
    return {};
  }, [regularError]);

  const translation = useMemo(() => {
    const translation = t(translationKey, { ...args });
    return translation === translationKey ? undefined : translation;
  }, [args, t, translationKey]);

  useEffect(() => {
    if (error == null || error instanceof Error || isDmkError(error)) return;
    logger.critical(`TranslatedError invalid usage: ${typeof error}`);
  }, [error]);

  const providerErrorName = error && field === "description" ? getProviderErrorName(error) : null;
  if (providerErrorName) {
    return <ProviderErrorDescription errorName={providerErrorName} dataTestId={dataTestId} />;
  }

  if (!error || !regularError) {
    // NOTE: Temporary handling of DMK errors
    if (isDmkError(error)) {
      const translatedKey = `errors.${error._tag}.${field}`;
      const translated = t(translatedKey);
      if (translated !== translatedKey) {
        return <Text>{translated}</Text>;
      } else {
        const message =
          field === "title"
            ? error._tag
            : ((error?.originalError as Error)?.message ?? error.message ?? error._tag);

        return <Text>{t(`errors.generic.${field}`, { message })}</Text>;
      }
    }

    return <></>;
  }

  if (!translation) {
    if (fallback) return <>{fallback}</>;
    const errorKey = `errors.generic.${field}`;
    const errorTranslation = t(errorKey, args);
    return errorKey === errorTranslation ? <></> : <>{errorTranslation}</>;
  }

  if (typeof translation !== "string") {
    return <ErrorList translation={translation} />;
  }

  // Specific to Ledger Status API
  const hasAnchorsInTranslation = translation.includes("<a");

  return (
    <>
      {hasAnchorsInTranslation ? (
        <ErrorWithAnchorContent html={translation} dataTestId={dataTestId} />
      ) : (
        <span data-testid={dataTestId}>
          <Trans i18nKey={translationKey} components={{ ...links }} values={args} />
        </span>
      )}

      {regularError && urls.errors[regularError.name] && !noLink && (
        <>
          {" "}
          <Text ff="Inter|SemiBold">
            <ExternalLink
              label={t("common.learnMore")}
              onClick={() => openURL(urls.errors[regularError.name])}
            />
          </Text>
        </>
      )}
    </>
  );
}
