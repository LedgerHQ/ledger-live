export type AddAccountTrackingNames = Readonly<{
  flow: string;
  scanningPage: string;
  foundPage: string;
  cannotAddPage: string;
  scanButtonPage: string;
  buttons: Readonly<{
    stop: string;
    continue: string;
    back: string;
    rescan: string;
  }>;
}>;
