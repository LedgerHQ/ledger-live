import React, { useEffect, useRef } from "react";
import type { BottomSheetModal, BottomSheetModalProps } from "@gorhom/bottom-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetView,
  type BottomSheetProps,
} from "@ledgerhq/lumen-ui-rnative";
import { NetworkHelpPanel } from "@features/flow-receive";
import { useTranslation } from "~/context/Locale";
import type { NetworkHelp } from "../hooks/useNetworkHelp";

const CONTENT_BOTTOM_SPACING = 16;

type NetworkHelpSheetProps = Readonly<{
  networkHelp: NetworkHelp;
}>;

const PushedBottomSheet = BottomSheet as React.FC<
  BottomSheetProps & Pick<BottomSheetModalProps, "stackBehavior">
>;

function NetworkHelpSheetContent({ currencyName }: Readonly<{ currencyName: string }>) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <BottomSheetView style={{ paddingBottom: insets.bottom + CONTENT_BOTTOM_SPACING }}>
      <BottomSheetHeader density="expanded" title={t("receiveAddress.networkHelp.title")} />
      <NetworkHelpPanel currencyName={currencyName} />
    </BottomSheetView>
  );
}

/**
 * "How to select the network?", above the drawer, which stays open underneath.
 * Not a QueuedBottomSheet on purpose: the queue shows one sheet at a time.
 */
export function NetworkHelpSheet({ networkHelp }: NetworkHelpSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const { isOpen, close } = networkHelp;

  useEffect(() => {
    if (isOpen) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [isOpen]);

  return (
    <PushedBottomSheet
      ref={sheetRef}
      stackBehavior="push"
      snapPoints={null}
      enableDynamicSizing
      onDismiss={close}
      testID="modular-drawer-network-help-sheet"
    >
      <NetworkHelpSheetContent currencyName={networkHelp.currencyName} />
    </PushedBottomSheet>
  );
}
