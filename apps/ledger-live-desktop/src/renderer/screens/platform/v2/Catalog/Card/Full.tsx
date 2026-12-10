import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { cn } from "LLD/utils/cn";
import { Logo } from "./Logo";
import { PropsCard } from "./types";
import { useCard } from "./hooks";
import { useTranslation } from "react-i18next";
import { useSelector } from "LLD/hooks/redux";
import { languageSelector } from "~/renderer/reducers/settings";
import { Cta } from "./Cta";
import { translateContent } from "@ledgerhq/live-common/wallet-api/logic/context";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";

export function FullCard(props: PropsCard<LiveAppManifest>) {
  const language = useSelector(languageSelector);
  const { t } = useTranslation();
  const { hostname, disabled, onClick } = useCard(props);

  const { manifest } = props;
  const highlighted = !!manifest.highlight;

  const subtitle = useMemo(
    () =>
      manifest.content.subtitle ? translateContent(manifest.content.subtitle, language) : undefined,
    [language, manifest.content.subtitle],
  );
  const cta = useMemo(
    () => (manifest.content.cta ? translateContent(manifest.content.cta, language) : undefined),
    [language, manifest.content.cta],
  );

  return (
    <Card
      type="interactive"
      data-testid={`platform-catalog-app-${manifest.id}`}
      disabled={disabled}
      onClick={onClick}
      className={cn(highlighted && "bg-gradient-to-br from-accent/30 to-accent/10")}
    >
      <CardHeader>
        <CardLeading>
          <Logo icon={manifest.icon} name={manifest.name} size="medium" disabled={disabled} />
          <CardContent>
            <CardContentTitle>{manifest.name}</CardContentTitle>
            <CardContentDescription>{subtitle || hostname}</CardContentDescription>
          </CardContent>
        </CardLeading>
        {manifest.branch !== "stable" && (
          <CardTrailing>
            <Tag
              label={t(`platform.catalog.branch.${manifest.branch}`)}
              appearance="gray"
              size="sm"
            />
          </CardTrailing>
        )}
      </CardHeader>
      <div className="flex flex-col gap-16 px-12 pb-12">
        <span className="body-3 text-muted">
          {manifest.content.shortDescription[language] ?? manifest.content.shortDescription.en}
        </span>
        {cta && <Cta text={cta} />}
      </div>
    </Card>
  );
}
