import React from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { DeviceModelId } from "@ledgerhq/devices";
import { NavBar, NavBarBackButton, NavBarTitle } from "@ledgerhq/lumen-ui-react";
import { CustomLockScreenTool, toDebugPath } from "@features/flow-settings-debug";
import { setDrawer } from "~/renderer/drawers/Provider";
import CustomImage from "~/renderer/screens/customImage";
import { CustomLockScreenPreview } from "~/renderer/screens/settings/sections/Developer/CustomLockScreenAssets";

export function CustomLockScreenToolScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-24 p-24">
      <NavBar>
        <NavBarBackButton
          aria-label={t("settings.debug.back")}
          onClick={() =>
            navigate(`/settings/${toDebugPath({ kind: "menu", section: "featuresAndFlows" })}`)
          }
        />
        <NavBarTitle>{t("settings.debug.entries.customLockScreen")}</NavBarTitle>
      </NavBar>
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
    </div>
  );
}
