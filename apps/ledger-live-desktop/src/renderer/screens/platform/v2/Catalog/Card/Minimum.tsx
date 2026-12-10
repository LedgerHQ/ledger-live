import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
} from "@ledgerhq/lumen-ui-react";
import { Logo } from "./Logo";
import { PropsCard } from "./types";
import { useCard } from "./hooks";
import { useSelector } from "LLD/hooks/redux";
import { languageSelector } from "~/renderer/reducers/settings";
import { RecentlyUsedManifest } from "@ledgerhq/live-common/wallet-api/react/types";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";

export function MinimumCard(props: PropsCard<RecentlyUsedManifest | LiveAppManifest>) {
  const { disabled, onClick } = useCard(props);
  const { manifest } = props;

  const lang = useSelector(languageSelector);
  const usedAt = useMemo(() => {
    if ("usedAt" in manifest && manifest.usedAt.unit) {
      const rtf = new Intl.RelativeTimeFormat(lang);
      return rtf.format(-manifest.usedAt.diff, manifest.usedAt.unit);
    }
  }, [lang, manifest]);

  return (
    <Card type="interactive" disabled={disabled} onClick={onClick} className="w-full">
      <CardHeader>
        <CardLeading>
          <Logo icon={manifest.icon} name={manifest.name} size="small" disabled={disabled} />
          <CardContent>
            <CardContentTitle>{manifest.name}</CardContentTitle>
            {usedAt && <CardContentDescription>{usedAt}</CardContentDescription>}
          </CardContent>
        </CardLeading>
      </CardHeader>
    </Card>
  );
}
