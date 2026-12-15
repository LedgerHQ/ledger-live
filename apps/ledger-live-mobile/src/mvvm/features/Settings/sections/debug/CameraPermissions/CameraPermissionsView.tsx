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
  labels,
}: Readonly<ReturnType<typeof useCameraPermissionsViewModel>>) {
  const renderCameraContent = (permissionGranted: boolean | null) => {
    if (!permissionGranted) {
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          {labels.waiting}
        </Text>
      );
    }
    if (!isFocused || !device) {
      return (
        <Text typography="body2" lx={{ color: "muted" }}>
          {labels.notFocused}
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
            {labels.optimistic}
          </Text>
          <Switch
            accessibilityLabel={labels.optimistic}
            checked={optimistic}
            onCheckedChange={onOptimisticChange}
          />
        </Box>
        {mounted ? (
          <RequiresCameraPermissions optimisticallyMountChildren={optimistic}>
            <CameraPermissionContext.Consumer>
              {({ permissionGranted }) => renderCameraContent(permissionGranted)}
            </CameraPermissionContext.Consumer>
          </RequiresCameraPermissions>
        ) : (
          <Button appearance="base" isFull onPress={onMount}>
            {labels.mount}
          </Button>
        )}
      </Box>
    </SettingsScrollView>
  );
}
