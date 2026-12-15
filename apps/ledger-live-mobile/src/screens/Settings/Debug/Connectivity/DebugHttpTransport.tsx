import React, { useCallback, useState } from "react";
import { Box, Button, TextInput } from "@ledgerhq/lumen-ui-rnative";
import { ScrollView, View } from "react-native";
import { track } from "@shared/analytics";
import { useDispatch } from "~/context/hooks";
import { useNavigation } from "@react-navigation/native";

import { DeviceModelId } from "@ledgerhq/types-devices";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { addKnownBleDevice } from "~/actions/ble";
import { NavigatorName, ScreenName } from "~/const";

const DebugHttpTransport = () => {
  const models = [
    DeviceModelId.nanoX,
    DeviceModelId.nanoSP,
    DeviceModelId.stax,
    DeviceModelId.europa,
  ];
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const dispatch = useDispatch();
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [model, setModelId] = useState(DeviceModelId.nanoX);

  const onAdd = useCallback(() => {
    const m = address.trim().match(/^((?:[0-9]{1,3}\.){3}[0-9]{1,3})(:([0-9]+))?/);
    if (!m) return;
    // eslint-disable-next-line prefer-const
    let [, ip, , port] = m;

    if (!port) port = "8435";

    track("DebugHttpTransportAdd");

    dispatch(
      addKnownBleDevice({
        id: `httpdebug|ws://${ip}:${port}`,
        name: name || address,
        modelId: model,
      }),
    );

    navigation.navigate(NavigatorName.Main, {
      screen: NavigatorName.MyLedger,
      params: {
        screen: ScreenName.MyLedgerChooseDevice,
      },
    });
  }, [address, dispatch, model, name, navigation]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Box lx={{ gap: "s16" }}>
          <Box lx={{ flexDirection: "row", flexWrap: "wrap", gap: "s8" }}>
            {models.map(modelId => (
              <Button
                key={modelId}
                appearance={modelId === model ? "base" : "gray"}
                size="sm"
                onPress={() => setModelId(modelId)}
              >
                {modelId}
              </Button>
            ))}
          </Box>
          <TextInput
            label="IP address"
            value={address}
            onChangeText={setAddress}
            autoFocus
            autoCorrect={false}
            placeholder="192.168.0.1"
          />
          <TextInput
            label="Name"
            value={name}
            onChangeText={setName}
            autoCorrect={false}
            placeholder="Some cool name"
            returnKeyType="done"
          />
          <Button appearance="base" size="lg" isFull disabled={!address} onPress={onAdd}>
            Add
          </Button>
        </Box>
      </ScrollView>
    </View>
  );
};

export default DebugHttpTransport;
