import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Flex
    testID="row"
    accessibilityLabel="row"
    aria-hidden={false}
    pointerEvents="box-none"
    onLayout={() => undefined}
    onTouchEnd={() => undefined}
    style={{ flexGrow: 1 }}
  >
    <Text>content</Text>
  </Flex>
);
