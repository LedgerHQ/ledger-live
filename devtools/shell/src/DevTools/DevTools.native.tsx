import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from "@react-navigation/native-stack";
import { BottomSheetModalProvider } from "@ledgerhq/lumen-ui-rnative";
import { type DevToolsBaseProps } from "./DevTools.types";
import { DevToolsProvider } from "../context";
import { DevToolsShellProvider } from "../context/shellContext";
import { useDevToolsViewModel } from "./useDevToolsViewModel";
import { CategoriesScreen } from "./screens/CategoriesScreen";
import { ToolsScreen } from "./screens/ToolsScreen";
import { ToolScreen } from "./screens/ToolScreen";
import type { DevToolsParamList } from "./navigation";

export interface DevToolsProps extends DevToolsBaseProps {
  readonly screenOptions?: NativeStackNavigationOptions;
}

const Stack = createNativeStackNavigator<DevToolsParamList>();

export function DevTools({ config = [], footer, screenOptions, initialToolId }: DevToolsProps) {
  const { shell, startToolId } = useDevToolsViewModel({ config, footer, initialToolId });

  return (
    <BottomSheetModalProvider>
      <DevToolsProvider value={config}>
        <DevToolsShellProvider value={shell}>
          <Stack.Navigator
            screenOptions={screenOptions}
            initialRouteName={startToolId ? "tool" : "categories"}
          >
            <Stack.Screen name="categories" component={CategoriesScreen} />
            <Stack.Screen name="tools" component={ToolsScreen} />
            <Stack.Screen
              name="tool"
              component={ToolScreen}
              initialParams={startToolId ? { toolId: startToolId } : undefined}
            />
          </Stack.Navigator>
        </DevToolsShellProvider>
      </DevToolsProvider>
    </BottomSheetModalProvider>
  );
}
