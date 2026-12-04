import { useEffect, useRef, useState } from "react";
import type {
  OfferedUpdate,
  UpdateOfferSheet,
  UpdateOfferSheetsProps,
  UpdateOfferSheetsViewProps,
} from "./types";
import { useUpdateOfferSheetsCopy } from "../../../../copy/useUpdateOfferSheetsCopy";

type OfferPhase = "offer" | "confirmSkip" | "answered";

type OfferAnswer = Readonly<{ key: string; phase: OfferPhase }>;

function updateKey(update: OfferedUpdate | null) {
  return update ? `${update.current}|${update.available}` : null;
}

export function useUpdateOfferSheetsViewModel({
  update,
  confirmSkip,
  suspendSheets,
  onUpdate,
  onSkip,
  onTrack,
}: UpdateOfferSheetsProps): UpdateOfferSheetsViewProps {
  const key = updateKey(update);
  const [answer, setAnswer] = useState<OfferAnswer | null>(null);
  const skippedKey = useRef<string | null>(null);
  const [shownUpdate, setShownUpdate] = useState(update);
  if (key === null && answer !== null) setAnswer(null);
  if (update && key !== updateKey(shownUpdate)) setShownUpdate(update);
  const copy = useUpdateOfferSheetsCopy(shownUpdate);

  useEffect(() => {
    if (key === null) skippedKey.current = null;
  }, [key]);

  const startPhase: OfferPhase = confirmSkip ? "confirmSkip" : "offer";
  const phase = key !== null && answer?.key === key ? answer.phase : startPhase;
  const visible = key !== null && !suspendSheets;
  const shownSheet = visibleSheet(visible, phase);
  const offeredSheet = visibleSheet(key !== null, phase);
  const trackedSheet = useRef<UpdateOfferSheet | null>(null);

  useEffect(() => {
    if (!offeredSheet) trackedSheet.current = null;
  }, [offeredSheet]);

  // On open, not on request: the sheet queue can hold a sheet back or drop it before it shows.
  const reportOpened = (sheet: UpdateOfferSheet) => {
    const showsAgainAfterSuspend = trackedSheet.current === sheet;
    if (showsAgainAfterSuspend) return;
    trackedSheet.current = sheet;
    onTrack?.({ type: "shown", sheet });
  };

  const answerWith = (next: OfferPhase) => {
    if (key !== null) setAnswer({ key, phase: next });
  };
  const requestUpdate = (sheet: UpdateOfferSheet) => {
    onTrack?.({ type: "pressed", sheet, button: "update" });
    answerWith("offer");
    onUpdate();
  };
  const skip = () => {
    if (key === null || phase !== "confirmSkip" || skippedKey.current === key) return;
    skippedKey.current = key;
    onTrack?.({ type: "pressed", sheet: "confirmSkip", button: "skip" });
    answerWith("answered");
    onSkip();
  };

  return {
    offer: {
      isOpen: visible && phase === "offer",
      ...copy.offer,
      onUpdate: () => requestUpdate("offer"),
      onClose: () => {
        if (shownSheet === "offer") onTrack?.({ type: "pressed", sheet: "offer", button: "close" });
        answerWith("confirmSkip");
      },
      onOpened: () => reportOpened("offer"),
    },
    skip: {
      isOpen: visible && phase === "confirmSkip",
      ...copy.skip,
      onUpdate: () => requestUpdate("confirmSkip"),
      onSkip: skip,
      onDismiss: () => {
        if (visible) skip();
      },
      onOpened: () => reportOpened("confirmSkip"),
    },
  };
}

function visibleSheet(visible: boolean, phase: OfferPhase): UpdateOfferSheet | null {
  if (!visible || phase === "answered") return null;
  return phase;
}
