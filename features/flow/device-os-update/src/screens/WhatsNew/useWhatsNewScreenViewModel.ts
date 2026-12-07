import { useCallback, useEffect } from "react";
import { OsUpdateButton, OsUpdatePage } from "../../analytics/analyticsTypes";
import { useOsUpdatePorts } from "../../hooks/OsUpdatePortsProvider";
import { useOsUpdateTracking } from "../../hooks/OsUpdateTrackingProvider";

export type WhatsNewScreenProps = Readonly<{
  name: string;
  version: string;
  notes: string | null;
  onOpenReleaseNotes: () => void;
  onStart: () => void;
  onClose: () => void;
}>;

export function useWhatsNewScreenViewModel({
  name,
  version,
  notes,
  onOpenReleaseNotes,
  onStart,
  onClose,
}: WhatsNewScreenProps) {
  const { trackPage, trackClick } = useOsUpdateTracking();
  const { renderReleaseNotes } = useOsUpdatePorts();

  useEffect(() => {
    trackPage({ page: OsUpdatePage.WHATS_NEW, osVersionTo: version });
  }, [trackPage, version]);

  const onPressStart = useCallback(() => {
    trackClick(OsUpdateButton.START);
    onStart();
  }, [trackClick, onStart]);
  const onPressBack = useCallback(() => {
    trackClick(OsUpdateButton.BACK);
    onClose();
  }, [trackClick, onClose]);
  const onPressReleaseNotes = useCallback(() => {
    trackClick(OsUpdateButton.RELEASE_NOTES);
    onOpenReleaseNotes();
  }, [trackClick, onOpenReleaseNotes]);

  return {
    name,
    releaseNotes: notes ? renderReleaseNotes(notes) : null,
    onPressStart,
    onPressBack,
    onPressReleaseNotes,
  };
}

export type WhatsNewScreenViewProps = ReturnType<typeof useWhatsNewScreenViewModel>;
