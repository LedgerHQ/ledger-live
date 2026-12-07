import React from "react";
import { Box, Button, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import { Camera } from "react-native-vision-camera";
import { SettingsScrollView } from "@features/flow-settings/native";
import RequiresCameraPermissions from "~/components/RequiresCameraPermissions";
import CameraPermissionContext from "~/components/RequiresCameraPermissions/CameraPermissionContext";
import type { useCameraPermissionsViewModel } from "./useCameraPermissionsViewModel";

export function CameraPermissionsView({
  optimistic,
  onOptimisticChange,
  mounted,
  onMount,
  isFocused,
  device,
}: ReturnType<typeof useCameraPermissionsViewModel>) {
  const renderCameraContent = (permissionGranted: boolean | null) => {
    if (!permissionGranted) {
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          waiting for permission (optimistic strategy)
        </Text>
      );
    }
    if (!isFocused || !device) {
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          screen not in focus, camera not mounted
        </Text>
      );
    }
    return (
      <Camera
        device={device}
        isActive={isFocused}
        style={{
          height: 200,
          width: 200,
          alignSelf: "center",
        }}
      />
    );
  };

  return (
    <SettingsScrollView>
      <Box lx={{ paddingHorizontal: "s16", gap: "s24" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s16" }}>
          <Text typography="body2" lx={{ color: "base", flex: 1 }}>
            Optimistic (wait the for first permission request to resolve before showing
            &quot;permission missing&quot; screen)
          </Text>
          <Switch checked={optimistic} onCheckedChange={onOptimisticChange} />
        </Box>
        {mounted ? (
          <RequiresCameraPermissions optimisticallyMountChildren={optimistic}>
            <CameraPermissionContext.Consumer>
              {({ permissionGranted }) => renderCameraContent(permissionGranted)}
            </CameraPermissionContext.Consumer>
          </RequiresCameraPermissions>
        ) : (
          <Button appearance="base" isFull onPress={onMount}>
            Mount a camera requiring component
          </Button>
        )}
      </Box>
    </SettingsScrollView>
  );
}
