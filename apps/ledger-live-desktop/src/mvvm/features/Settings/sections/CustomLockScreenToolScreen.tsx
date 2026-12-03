import React from "react";
import { DeviceModelId } from "@ledgerhq/devices";
import { CustomLockScreenTool } from "@features/flow-settings-debug";
import { setDrawer } from "~/renderer/drawers/Provider";
import CustomImage from "~/renderer/screens/customImage";
import { CustomLockScreenPreview } from "~/renderer/screens/settings/sections/Developer/CustomLockScreenAssets";

export function CustomLockScreenToolScreen() {
  return (
    <CustomLockScreenTool
      launch={model =>
        setDrawer(
          CustomImage,
          {
            deviceModelId: DeviceModelId[model],
            hasCustomLockScreen: false,
            setHasCustomLockScreen: () => {},
          },
          { forceDisableFocusTrap: true },
        )
      }
      renderAssets={model => <CustomLockScreenPreview deviceModelId={DeviceModelId[model]} />}
    />
  );
}
