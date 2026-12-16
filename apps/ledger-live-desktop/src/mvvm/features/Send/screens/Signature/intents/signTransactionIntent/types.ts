export type SignatureExtraProps = Readonly<{
  sponsoredTransfer: boolean;
  deviceName?: string;
  onDeviceConfirmationShown: () => void;
}>;
