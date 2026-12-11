import React from "react";
import {
  MockServerSettingsForm,
  type MockServerSettingsFormProps,
} from "@features/flow-device-mock-server";
import { ScrollView } from "react-native";

export function MockServerSettingsView(props: MockServerSettingsFormProps) {
  return (
    <ScrollView contentContainerStyle={{ paddingVertical: 16 }} keyboardShouldPersistTaps="handled">
      <MockServerSettingsForm {...props} />
    </ScrollView>
  );
}
