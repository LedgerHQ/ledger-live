import React from "react";
import { useNavigation } from "@react-navigation/native";
import { DeviceModelId } from "@ledgerhq/devices";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { CustomLockScreenTool } from "@features/flow-settings-debug";
import { SettingsScrollView } from "@features/flow-settings/native";
import { NavigatorName, ScreenName } from "~/const";
import { CustomImageGraphics } from "~/screens/Settings/Debug/Features/CustomImageGraphics";

export function CustomLockScreenToolScreen() {
  const navigation = useNavigation();
  return (
    <SettingsScrollView>
      <Box lx={{ paddingHorizontal: "s8", gap: "s24" }}>
        <CustomLockScreenTool
          launch={model =>
            navigation.navigate(NavigatorName.CustomImage, {
              screen: ScreenName.CustomImageStep0Welcome,
              params: { device: null, deviceModelId: DeviceModelId[model] },
            })
          }
          renderAssets={model => <CustomImageGraphics deviceModelId={DeviceModelId[model]} />}
        />
      </Box>
    </SettingsScrollView>
  );
}
