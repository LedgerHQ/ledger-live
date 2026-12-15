export type ToastsToolProps = Readonly<{
  broadcast: Readonly<{
    onShow: () => void;
    unavailableReason: string | null;
  }>;
}>;
