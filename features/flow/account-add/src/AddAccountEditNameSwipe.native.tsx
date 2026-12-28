import React, { type ReactNode } from "react";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";

type AddAccountEditNameSwipeProps = Readonly<{
  children: ReactNode;
  testID: string;
  onEditName: () => void;
}>;

export function AddAccountEditNameSwipe({
  children,
  testID,
  onEditName,
}: AddAccountEditNameSwipeProps) {
  const { t } = useTranslation();
  return (
    <ReanimatedSwipeable
      friction={2}
      leftThreshold={50}
      renderLeftActions={(_progress, _translation, swipeable) => (
        <Box lx={{ justifyContent: "center", paddingEnd: "s8" }}>
          <Button
            appearance="base"
            size="sm"
            testID={testID}
            onPress={() => {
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
    </ReanimatedSwipeable>
  );
}
