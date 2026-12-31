import React, { useEffect, useState, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "@ledgerhq/lumen-ui-react";
import { useFeature } from "@features/platform-feature-flags";
import {
  getSwapProvider,
  type AdditionalProviderConfig,
} from "@ledgerhq/live-common/exchange/providers/swap";
import {
  getProviderName,
  getProviderTermsOfUseUrl,
} from "@ledgerhq/live-common/exchange/swap/utils/index";
import { openURL } from "~/renderer/linking";

export function ExchangeLink({ href, children }: Readonly<{ href: string; children?: ReactNode }>) {
  return (
    <Link
      appearance="accent"
      size="sm"
      href={href}
      onClick={event => {
        event.preventDefault();
        openURL(href);
      }}
    >
      {children}
    </Link>
  );
}

function getTermsKey(providerName: string, kyc: boolean, detailed: boolean) {
  switch (providerName) {
    case "Exodus":
      return "DeviceAction.swap.exodusAcceptTerms";
    case "NEAR Intents":
      return "DeviceAction.swap.nearIntentsAcceptTerms";
    case "Changelly":
      if (kyc) {
        return detailed
          ? "DeviceAction.swap.changellyAcceptTerms"
          : "DeviceAction.swap.changellySimplifiedAcceptTerms";
      }
      break;
    case "CIC":
      if (kyc) return "DeviceAction.swap.cicAcceptTerms";
      break;
  }
  return "DeviceAction.swap.acceptTerms";
}

type Props = Readonly<{ provider: string; detailed: boolean; sponsored: boolean }>;

export function SwapTermsFooter({ provider, detailed, sponsored }: Props) {
  const { t } = useTranslation();
  const kyc = !!useFeature("ptxSwapLiveAppKycWarning")?.enabled;
  const [config, setConfig] = useState<AdditionalProviderConfig>();
  const name = getProviderName(provider) || config?.displayName || provider;
  const terms = config?.termsOfUseUrl || getProviderTermsOfUseUrl(provider);
  const key = getTermsKey(name, kyc, detailed);
  const needsLinks = kyc && (name === "Changelly" || name === "CIC");

  useEffect(() => {
    if (!needsLinks && getProviderTermsOfUseUrl(provider)) return;
    let active = true;
    void getSwapProvider(provider).then(
      data => {
        if (active) setConfig(data);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [provider, needsLinks]);

  if (!terms && !sponsored) return null;
  const links = [{ id: "terms", url: terms }];
  if (needsLinks) {
    links.push(
      { id: "amlKyc", url: config?.usefulUrls?.[1] },
      { id: "support", url: config?.usefulUrls?.[2] },
    );
  }
  return (
    <p className="text-center body-2 text-muted" data-testid="swap-drawer-footer-terms">
      {terms && (
        <Trans
          i18nKey={key}
          values={{ provider: name }}
          components={links.map(({ id, url }) =>
            url ? <ExchangeLink key={id} href={url} /> : <span key={id} />,
          )}
        />
      )}
      {sponsored && ` ${t("DeviceAction.swap.acceptTermsSponsored")}`}
    </p>
  );
}
