import React, { useEffect } from "react";
import { Spinner, Spot } from "@ledgerhq/lumen-ui-react";
import { QrCodeScanner } from "@ledgerhq/lumen-ui-react/symbols";
import TranslatedError from "~/renderer/components/TranslatedError";
import { useQrCodeScanner } from "../hooks/useQrCodeScanner";

type RecipientQrScannerProps = Readonly<{
  onPick: (code: string) => void;
  onErrorShown?: (error: Error) => void;
}>;

const TARGET_SIZE = 176;
const targetStyle = { width: TARGET_SIZE, height: TARGET_SIZE } as const;

/**
 * Blurs the frame in a single layer, then punches the target area out of it. One surface keeps
 * the blur uniform, where several adjacent ones each sample only their own backdrop and seam
 * along the edges they share.
 */
const blurCutoutStyle = {
  maskImage: "linear-gradient(#000, #000), linear-gradient(#000, #000)",
  maskSize: `100% 100%, ${TARGET_SIZE}px ${TARGET_SIZE}px`,
  maskPosition: "center, center",
  maskRepeat: "no-repeat",
  maskComposite: "exclude",
} as const;

export function RecipientQrScanner({ onPick, onErrorShown }: RecipientQrScannerProps) {
  const { videoRef, error, isLoading } = useQrCodeScanner({ onPick });

  useEffect(() => {
    if (error) onErrorShown?.(error);
  }, [error, onErrorShown]);

  return (
    <div className="px-16 pb-16" data-testid="send-recipient-qr-scanner">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-muted">
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-10 px-24">
            <Spot icon={QrCodeScanner} size={56} />
            <p className="body-2 text-center text-muted">
              <TranslatedError error={error} />
            </p>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />

            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <Spinner size={24} />
              </div>
            ) : (
              <>
                <div
                  className="absolute inset-0 bg-black/20 backdrop-blur-md"
                  style={blurCutoutStyle}
                />
                <div
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={targetStyle}
                >
                  <div className="absolute top-0 start-0 size-24 rounded-ss-xs border-t-2 border-s-2 border-white" />
                  <div className="absolute top-0 end-0 size-24 rounded-se-xs border-t-2 border-e-2 border-white" />
                  <div className="absolute bottom-0 start-0 size-24 rounded-es-xs border-b-2 border-s-2 border-white" />
                  <div className="absolute end-0 bottom-0 size-24 rounded-ee-xs border-e-2 border-b-2 border-white" />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
