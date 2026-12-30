import React, { type ReactNode } from "react";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { AddAccountSwipeHint } from "./AddAccountSwipeHint";

type AddAccountEditNameSwipeProps = Readonly<{
  children: ReactNode;
  testID: string;
  showHint?: boolean;
  onSwipeStart?: () => void;
  onEditName: () => void;
}>;

export function AddAccountEditNameSwipe({
  children,
  testID,
  showHint = false,
  onSwipeStart,
  onEditName,
}: AddAccountEditNameSwipeProps) {
  const { t } = useTranslation();
  return (
    <ReanimatedSwipeable
      friction={2}
      leftThreshold={50}
      onSwipeableOpenStartDrag={onSwipeStart}
      onSwipeableWillOpen={onSwipeStart}
      renderLeftActions={(_progress, _translation, swipeable) => (
        <Box lx={{ justifyContent: "center", paddingEnd: "s8" }}>
          <Button
            appearance="base"
            size="sm"
            testID={testID}
            onPress={() => {
              onSwipeStart?.();
              swipeable.close();
              onEditName();
            }}
          >
            {t("addAccount.flow.editName")}
          </Button>
        </Box>
      )}
    >
      {children}
      {showHint ? <AddAccountSwipeHint /> : null}
    </ReanimatedSwipeable>
  );
}
