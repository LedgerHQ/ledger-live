import { Text } from "react-native";
import { ScrollContainer } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <ScrollContainer
    testID="screen"
    accessibilityLabel="screen"
    aria-hidden={false}
    pointerEvents="box-none"
    onLayout={() => undefined}
    contentContainerStyle={{ padding: 4 }}
    showsHorizontalScrollIndicator={false}
  >
    <Text>content</Text>
  </ScrollContainer>
);
