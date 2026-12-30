import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, Flex, SelectableList, Switch, Text, VerticalTimeline } from "@ledgerhq/native-ui";
import InstallSetOfApps from "~/components/DeviceAction/InstallSetOfApps";
import SelectDevice2 from "~/components/SelectDevice2";
import type { InstallSetOfAppsToolViewProps } from "./useInstallSetOfAppsToolViewModel";

export function InstallSetOfAppsToolView({
  isFeatureEnabled,
  apps,
  isOverride,
  isCompleted,
  nonce,
  device,
  restoreMode,
  selectedLastSeenDevice,
  possibleDevices,
  formatEstimatedTime,
  onSelectDevice,
  onOverrideDependencies,
  onComplete,
  onReset,
  setRestoreMode,
  setSelectedLastSeenDevice,
}: Readonly<InstallSetOfAppsToolViewProps>) {
  return (
    <>
      <Flex px={8}>
        <Switch checked={restoreMode} onChange={setRestoreMode} label="Restore mode" />
        {restoreMode && (
          <>
            <Text py={6}>Select last model id</Text>
            <SelectableList
              currentValue={selectedLastSeenDevice}
              onChange={setSelectedLastSeenDevice}
            >
              {possibleDevices.map(option => {
                return (
                  <SelectableList.Element key={option.id} value={option.id}>
                    {option.name}
                  </SelectableList.Element>
                );
              })}
            </SelectableList>
          </>
        )}
      </Flex>
      <View style={styles.root}>
        {device ? (
          <VerticalTimeline
            steps={[
              {
                key: "fakeStep0",
                title: "Dummy step completed #1",
                status: "completed",
              },
              {
                key: "fakeStep1",
                title: "Dummy step completed #2",
                status: "completed",
              },
              isFeatureEnabled
                ? {
                    key: "fakeStep2",
                    title: isCompleted ? "Blockchain apps installed" : "Install Blockchain apps",
                    status: isCompleted ? "completed" : "active",
                    estimatedTime: 180,
                    renderBody: (isDisplayed: boolean) =>
                      isDisplayed ? (
                        <InstallSetOfApps
                          restore={restoreMode}
                          key={`${nonce}_installSetOfApps`}
                          device={device}
                          onResult={onComplete}
                          onError={onReset}
                          dependencies={apps}
                          debugLastSeenDeviceModelId={selectedLastSeenDevice}
                          keepReadOnlyMode
                        />
                      ) : (
                        <View
                          style={{
                            height: Math.max(90 + apps.length * 50, 300),
                          }}
                        />
                      ),
                  }
                : null,
              {
                key: "fakeStep3",
                title: `End of setup`,
                status: isCompleted ? "active" : "inactive",
              },
            ].filter(Boolean)}
            formatEstimatedTime={formatEstimatedTime}
          />
        ) : (
          <Flex>
            <SelectDevice2 onSelect={onSelectDevice} requestToSetHeaderOptions={() => undefined} />
            <Button type="main" onPress={onOverrideDependencies}>
              {isOverride ? "Use app list from feature flag" : "Use known bad app list"}
            </Button>
          </Flex>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    padding: 16,
  },
  box: {
    padding: 10,
  },
});
