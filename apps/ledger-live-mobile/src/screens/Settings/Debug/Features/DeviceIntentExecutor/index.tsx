import React from "react";
import { useNavigation } from "@react-navigation/native";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { SettingsScrollView } from "@features/flow-settings/native";
import { ScreenName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";

export default function DebugDeviceIntentExecutor() {
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();

  return (
    <SettingsScrollView>
      <Box lx={{ paddingHorizontal: "s16", gap: "s12" }}>
        <Box lx={{ padding: "s12", borderRadius: "md", backgroundColor: "muted", gap: "s4" }}>
          <Text typography="body1SemiBold" lx={{ color: "base" }}>
            Device Intent Executor Debug
          </Text>
          <Text typography="body3" lx={{ color: "muted" }}>
            Pick the area of the Device Intent Executor you want to exercise.
          </Text>
        </Box>

        <DebugEntry
          title="Device Action Content"
          description="Preview the reusable mobile component for device action copy, banner, and lotties."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorContent)}
        />
        <DebugEntry
          title="Info State"
          description="Preview the reusable mobile state component for presets, copy, banners, and actions."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorInfoState)}
        />
        <DebugEntry
          title="Orchestration"
          description="Run the existing chained intent playground to test DIE core orchestration."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorOrchestration)}
        />
        <DebugEntry
          title="Contacts validation"
          description="Run the Contacts register-external-address intent with deterministic development input."
          onPress={() =>
            navigation.navigate(ScreenName.DebugDeviceIntentExecutorContactsValidation)
          }
        />
        <DebugEntry
          title="Initialization"
          description="Run one echo intent after initialization to inspect the extracted device context."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorInitialization)}
        />
        <DebugEntry
          title="Initializer States"
          description="Preview every initializer UI state with mock data inside the bottom sheet."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorInitializerStates)}
        />
        <DebugEntry
          title="Connect Device"
          description="Run connectDevice to inspect UI states, callbacks, and connection results."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorConnectDevice)}
        />
        <DebugEntry
          title="Connect New Device"
          description="Run the ConnectNewDevice component to pair a new device and log its callback calls."
          onPress={() => navigation.navigate(ScreenName.DebugDeviceIntentExecutorConnectNewDevice)}
        />
        <DebugEntry
          title="Connect Known Or New Device"
          description="Run the ConnectKnownOrNewDevice component, the device list of My Wallet, and log its callback calls."
          onPress={() =>
            navigation.navigate(ScreenName.DebugDeviceIntentExecutorConnectKnownOrNewDevice)
          }
        />
        <DebugEntry
          title="Connect New Device animations"
          description="Preview each ConnectNewDevice Lottie in the light and the dark theme."
          onPress={() =>
            navigation.navigate(ScreenName.DebugDeviceIntentExecutorConnectNewDeviceAnimations)
          }
        />
      </Box>
    </SettingsScrollView>
  );
}

function DebugEntry({
  title,
  description,
  onPress,
}: Readonly<{
  title: string;
  description: string;
  onPress: () => void;
}>) {
  return (
    <Box lx={{ padding: "s12", borderRadius: "md", backgroundColor: "muted", gap: "s8" }}>
      <Text typography="body1SemiBold" lx={{ color: "base" }}>
        {title}
      </Text>
      <Text typography="body3" lx={{ color: "muted" }}>
        {description}
      </Text>
      <Button appearance="base" isFull onPress={onPress}>
        Open {title}
      </Button>
    </Box>
  );
}
