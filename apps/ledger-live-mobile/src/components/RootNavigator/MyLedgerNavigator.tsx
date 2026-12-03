import React, { useMemo } from "react";
import { useTheme } from "styled-components/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ScreenName } from "~/const";
import MyLedgerChooseDeviceScreen from "~/screens/MyLedgerChooseDevice";
import MyLedgerDeviceScreen from "~/screens/MyLedgerDevice";
import { getStackNavigatorConfig } from "~/navigation/navigatorConfig";
import { MyLedgerNavigatorStackParamList } from "./types/MyLedgerNavigator";
import { wallet40HeaderOptions } from "~/screens/MyLedgerChooseDevice/wallet40HeaderOptions";

const wallet40GestureHeaderOptions = { ...wallet40HeaderOptions, gestureEnabled: true };

export default function MyLedgerNavigator() {
  const { colors } = useTheme();
  const stackNavConfig = useMemo(() => getStackNavigatorConfig(colors), [colors]);

  return (
    <Stack.Navigator screenOptions={stackNavConfig}>
      <Stack.Screen
        name={ScreenName.MyLedgerChooseDevice}
        component={MyLedgerChooseDeviceScreen}
        options={wallet40GestureHeaderOptions}
      />
      <Stack.Screen
        name={ScreenName.MyLedgerDevice}
        component={MyLedgerDeviceScreen}
        options={wallet40GestureHeaderOptions}
      />
    </Stack.Navigator>
  );
}

const Stack = createNativeStackNavigator<MyLedgerNavigatorStackParamList>();
