import React from "react";
import {
  Button,
  IconButton,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  SpotNumber,
  useTheme,
} from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";
import { TrackScreen } from "@shared/analytics-react";
import { deviceVersionProps } from "@features/platform-device-onboarding-analytics";
import { TopGlow } from "../../components/TopGlow/TopGlow";
import { recoverRestoreTestIds } from "../../testIds";
import recoverShieldDark from "../../assets/recoverShieldDark.webp";
import recoverShieldLight from "../../assets/recoverShieldLight.webp";
import type { RecoverRestoreViewProps } from "./types";
import { restoreEventProps, restoreWithRecoverPage } from "./useRecoverRestoreViewModel";

function RecoverIllustration() {
  const { colorScheme } = useTheme();
  const source = colorScheme === "light" ? recoverShieldLight : recoverShieldDark;
  return <img src={source} alt="" className="h-[200px] w-full object-contain" />;
}

export function RecoverRestoreView({
  title,
  description,
  rows,
  continueLabel,
  closeLabel,
  onClose,
  onContinue,
  deviceType,
  deviceVersions,
}: RecoverRestoreViewProps) {
  return (
    <div
      className="relative isolate flex h-full flex-col bg-canvas"
      data-testid={recoverRestoreTestIds.screen}
    >
      <TopGlow testID={recoverRestoreTestIds.glow} />
      <TrackScreen
        name={restoreWithRecoverPage}
        refreshSource={false}
        {...restoreEventProps}
        {...(deviceType === null ? {} : { deviceType })}
        {...deviceVersionProps(deviceVersions)}
      />
      <div className="absolute end-0 top-0 p-16">
        <IconButton
          appearance="transparent"
          size="md"
          icon={Close}
          aria-label={closeLabel}
          onClick={onClose}
          data-testid={recoverRestoreTestIds.close}
        />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-24 px-16">
        <RecoverIllustration />
        <div className="flex max-w-400 flex-col gap-8 text-center">
          <h1 className="heading-3-semi-bold text-base">{title}</h1>
          <p className="body-2 text-muted">{description}</p>
        </div>
        <div className="w-full max-w-400">
          {rows.map(row => (
            <ListItem key={row.id}>
              <ListItemLeading>
                <SpotNumber value={row.number} size={48} />
                <ListItemContent>
                  <ListItemDescription>{row.description}</ListItemDescription>
                </ListItemContent>
              </ListItemLeading>
            </ListItem>
          ))}
        </div>
      </div>
      <div className="mx-auto w-full max-w-400 px-16 pb-24">
        <Button
          appearance="base"
          size="lg"
          isFull
          onClick={onContinue}
          data-testid={recoverRestoreTestIds.continue}
        >
          {continueLabel}
        </Button>
      </div>
    </div>
  );
}
