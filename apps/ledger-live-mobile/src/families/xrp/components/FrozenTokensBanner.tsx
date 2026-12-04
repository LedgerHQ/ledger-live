import React from "react";
import { Linking } from "react-native";
import { Button } from "@ledgerhq/lumen-ui-rnative";
import { ExternalLink } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { useLocalizedUrl } from "LLM/hooks/useLocalizedUrls";
import { useTranslation } from "~/context/Locale";
import { urls } from "~/utils/urls";
import { FullTextBanner } from "./FullTextBanner";

export function FrozenTokensBanner({ tokens }: Readonly<{ tokens: TokenCurrency[] }>) {
  const { t } = useTranslation();
  const learnMoreUrl = useLocalizedUrl(urls.xrp.learnMore);

  if (tokens.length === 0) return null;

  const count = tokens.length;

  const tickers = tokens.map(token => token.ticker).join(", ");

  return (
    <FullTextBanner
      appearance="warning"
      title={t("xrp.frozenBanner.title", { count, tickers })}
      description={t("xrp.frozenBanner.description", { count })}
      primaryAction={
        <Button
          appearance="transparent"
          size="sm"
          icon={ExternalLink}
          onPress={() => Linking.openURL(learnMoreUrl)}
        >
          {t("common.learnMore")}
        </Button>
      }
      testID="xrp-frozen-tokens-banner"
    />
  );
}
