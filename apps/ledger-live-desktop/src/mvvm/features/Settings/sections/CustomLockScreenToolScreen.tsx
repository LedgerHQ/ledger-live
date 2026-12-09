import React from "react";
import { Navigate, useNavigate } from "react-router";
import { DeviceModelId } from "@ledgerhq/devices";
import { CustomLockScreenTool } from "@features/flow-settings-debug";
import { DebugToolPage } from "@features/flow-settings-debug/web";
import { useFeature } from "@features/platform-feature-flags";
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

export function LegacyCustomLockScreenToolRoute() {
  const navigate = useNavigate();
  const newSettings = useFeature("newSettings");

  if (newSettings?.enabled) return <Navigate to="/settings/debug/customLockScreen" replace />;

  return (
    <DebugToolPage
      tool="customLockScreen"
      navigation={{ open: () => navigate("/settings/developer") }}
    >
      <CustomLockScreenToolScreen />
    </DebugToolPage>
  );
}
