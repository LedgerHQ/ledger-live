import type { ImageSourcePropType } from "react-native";
import type { SetupInfoCard } from "../../../../types";

export type SetupInfoProps = Readonly<{
  /** The card of the current setup stage; none hides the card. */
  card: SetupInfoCard | undefined;
  /** Another sheet (device locked, quit confirmation) takes the screen: hide the info sheet. */
  suspendSheets: boolean;
  /** The device can back up to and restore from a Recovery Key. */
  reportsRecoveryKey: boolean;
}>;

export type InfoSheetIllustration = Readonly<{
  kind: "recoveryPhrase" | "recoveryKey";
  source: ImageSourcePropType;
}>;

export type InfoSheetRow = Readonly<{ title: string; description: string }>;

export type InfoCardProps = Readonly<{ title: string; onPress: () => void }>;

export type InfoSheetProps = Readonly<{
  isOpen: boolean;
  title?: string;
  illustration?: InfoSheetIllustration;
  rows: readonly InfoSheetRow[];
  paragraphs: readonly string[];
  linkLabel: string;
  onOpenLink: () => void;
  onClose: () => void;
}>;

export type SetupInfoViewProps = Readonly<{
  infoCard: InfoCardProps | null;
  infoSheet: InfoSheetProps | null;
}>;
