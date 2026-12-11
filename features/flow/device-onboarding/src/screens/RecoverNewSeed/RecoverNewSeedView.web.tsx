import React, { useEffect } from "react";
import {
  Button,
  DialogBody,
  DialogHeader,
  IconButton,
  Spot,
  useTheme,
} from "@ledgerhq/lumen-ui-react";
import { Close, IdCard, ShieldCheck, Wallet } from "@ledgerhq/lumen-ui-react/symbols";
import { Karaoke } from "@shared/ui-karaoke/web";
import { FunnelDialog } from "../../components/FunnelDialog/FunnelDialog";
import { recoverNewSeedTestIds } from "../../testIds";
import recoverShieldDark from "../../assets/recoverShieldDark.webp";
import recoverShieldLight from "../../assets/recoverShieldLight.webp";
import type { RecoverNewSeedViewProps, RecoverSheetPoint } from "./types";

const FIRST_PHRASE_MS = 2000;
const NEXT_PHRASE_MS = 2300;
const PHRASE_WAITS_MS = [FIRST_PHRASE_MS, NEXT_PHRASE_MS, NEXT_PHRASE_MS];

const pointIcons = {
  identity: IdCard,
  security: ShieldCheck,
  legacy: Wallet,
} as const satisfies Record<RecoverSheetPoint["id"], unknown>;

export function RecoverNewSeedView({
  phrases,
  tapLabel,
  closeLabel,
  title,
  description,
  price,
  protectLabel,
  skipLabel,
  onAdvance,
  onProtect,
  onSkip,
  onClose,
  sheet,
}: RecoverNewSeedViewProps) {
  return (
    <Karaoke.Root
      phrases={phrases}
      tapLabel={tapLabel}
      autoAdvanceMs={PHRASE_WAITS_MS}
      onAdvance={onAdvance}
      testID={recoverNewSeedTestIds.screen}
    >
      <Karaoke.Sequence />
      <Karaoke.Final>
        <Explanation
          title={title}
          description={description}
          price={price}
          protectLabel={protectLabel}
          skipLabel={skipLabel}
          onProtect={onProtect}
          onSkip={onSkip}
        />
      </Karaoke.Final>
      <div className="absolute end-0 top-0 p-16">
        <IconButton
          appearance="transparent"
          size="md"
          icon={Close}
          aria-label={closeLabel}
          onClick={onClose}
          data-testid={recoverNewSeedTestIds.close}
        />
      </div>
      {sheet ? <DetailDialog {...sheet} /> : null}
    </Karaoke.Root>
  );
}

function Explanation({
  title,
  description,
  price,
  protectLabel,
  skipLabel,
  onProtect,
  onSkip,
}: Readonly<
  Pick<
    RecoverNewSeedViewProps,
    "title" | "description" | "price" | "protectLabel" | "skipLabel" | "onProtect" | "onSkip"
  >
>) {
  return (
    <div className="flex h-full flex-col px-16 pb-24">
      <div className="flex flex-1 flex-col items-center justify-center gap-16 text-center">
        <RecoverIllustration />
        <h1 className="heading-3-semi-bold max-w-400 text-base">{title}</h1>
        <p className="body-2 max-w-400 text-muted">{description}</p>
      </div>
      <div className="mx-auto flex w-full max-w-400 flex-col gap-16">
        <p className="body-3 text-center text-muted">{price}</p>
        <Button
          appearance="base"
          size="lg"
          isFull
          onClick={onProtect}
          data-testid={recoverNewSeedTestIds.protect}
        >
          {protectLabel}
        </Button>
        <Button
          appearance="gray"
          size="lg"
          isFull
          onClick={onSkip}
          data-testid={recoverNewSeedTestIds.skip}
        >
          {skipLabel}
        </Button>
      </div>
    </div>
  );
}

function RecoverIllustration() {
  const { colorScheme } = useTheme();
  const source = colorScheme === "light" ? recoverShieldLight : recoverShieldDark;
  return <img src={source} alt="" className="h-[200px] w-full object-contain" />;
}

function DetailDialog({
  title,
  points,
  startLabel,
  remindLabel,
  onStart,
  onRemind,
  onClose,
  onOpened,
}: NonNullable<RecoverNewSeedViewProps["sheet"]>) {
  useEffect(onOpened, [onOpened]);

  return (
    <FunnelDialog isOpen onClose={onClose} ariaLabel={title} testID={recoverNewSeedTestIds.sheet}>
      <DialogHeader density="compact" onClose={onClose} />
      <DialogBody
        className="flex flex-col gap-24 px-24 pb-24"
        data-testid={recoverNewSeedTestIds.sheetContent}
      >
        <h2 className="heading-3-semi-bold text-base">{title}</h2>
        <div className="flex flex-col">
          {points.map(point => (
            <div key={point.id} className="flex items-center gap-16 py-12">
              <Spot size={40} icon={pointIcons[point.id]} />
              <div className="flex flex-col gap-4">
                <p className="body-1-semi-bold text-base">{point.title}</p>
                <p className="body-2 text-muted">{point.description}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-16">
          <Button
            appearance="base"
            size="lg"
            isFull
            onClick={onStart}
            data-testid={recoverNewSeedTestIds.sheetStart}
          >
            {startLabel}
          </Button>
          <Button
            appearance="gray"
            size="lg"
            isFull
            onClick={onRemind}
            data-testid={recoverNewSeedTestIds.sheetRemind}
          >
            {remindLabel}
          </Button>
        </div>
      </DialogBody>
    </FunnelDialog>
  );
}
