import React, { useCallback } from "react";
import { Spot } from "@ledgerhq/lumen-ui-react";
import { Search as SearchIcon } from "@ledgerhq/lumen-ui-react/symbols";
import { HTTP_REGEX } from "@ledgerhq/live-common/wallet-api/constants";
import { useTranslation, Trans } from "react-i18next";
import { openURL } from "~/renderer/linking";
import { Search } from "../../../hooks";

export function NoResult({ input }: Pick<Search, "input">) {
  const { t } = useTranslation();

  const onClickLink = useCallback(() => {
    openURL(input, "PlatformCatalogSearch");
  }, [input]);

  return (
    <div className="flex h-[400px] flex-col items-center justify-center gap-24 text-center">
      <Spot icon={SearchIcon} />
      <div className="flex flex-col items-center gap-8">
        <span className="heading-4-semi-bold text-base">
          {t("platform.catalog.warnings.notFound")}
        </span>
        <span className="body-2 text-muted">
          {input.match(HTTP_REGEX) ? (
            <Trans
              i18nKey="platform.catalog.warnings.retrySearchKeywordAndUrl"
              values={{ search: input }}
              components={{
                Link: (
                  <button
                    type="button"
                    onClick={onClickLink}
                    className="text-interactive underline"
                  />
                ),
              }}
            />
          ) : (
            t("platform.catalog.warnings.retrySearchKeyword")
          )}
        </span>
      </div>
    </div>
  );
}
