import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import Animation from "~/components/Animation";
import DeviceActionModal from "~/components/DeviceActionModal";
import GenericErrorView from "~/components/GenericErrorView";
import SafeAreaView from "~/components/SafeAreaView";
import SelectDevice2 from "~/components/SelectDevice2";
import { getDeviceAnimation, getDeviceAnimationStyles } from "~/helpers/getDeviceAnimation";
import type { DeviceViewModel } from "./useDeviceViewModel";

const ignoreHeaderRequest = () => undefined;

export function DeviceView({
  t,
  theme,
  action,
  request,
  device,
  exportDevice,
  exporting,
  error,
  onSelectDevice,
  onAppResult,
  onDeviceActionError,
  onDeviceActionClose,
  onRetry,
  onClose,
  trackScreen,
}: Readonly<DeviceViewModel>) {
  if (error) {
    return (
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <TrackScreen key={trackScreen.name} {...trackScreen} />
        <Box lx={{ flex: 1, padding: "s16" }}>
          <GenericErrorView error={error} />
        </Box>
        <Box lx={{ padding: "s16", gap: "s8" }}>
          <Button appearance="base" size="lg" isFull onPress={onRetry} testID="zcash-device-retry">
            {t("common.retry")}
          </Button>
          <Button appearance="gray" size="lg" isFull onPress={onClose} testID="zcash-device-close">
            {t("common.close")}
          </Button>
        </Box>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <TrackScreen key={trackScreen.name} {...trackScreen} />
      {exporting && exportDevice ? (
        <Box lx={{ flex: 1, alignItems: "center", justifyContent: "center", padding: "s24" }}>
          <Animation
            source={getDeviceAnimation({ modelId: exportDevice.modelId, key: "verify", theme })}
            style={getDeviceAnimationStyles(exportDevice.modelId)}
          />
          <Text typography="heading3SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {t("zcash.activation.device.text")}
          </Text>
        </Box>
      ) : (
        <Box lx={{ flex: 1, paddingHorizontal: "s16", paddingVertical: "s8" }}>
          <SelectDevice2
            onSelect={onSelectDevice}
            stopBleScanning={!!device}
            requestToSetHeaderOptions={ignoreHeaderRequest}
          />
        </Box>
      )}
      <DeviceActionModal
        action={action}
        device={device}
        request={request}
        onClose={onDeviceActionClose}
        onResult={onAppResult}
        onError={onDeviceActionError}
        analyticsPropertyFlow="exportUfvk"
      />
    </SafeAreaView>
  );
}
