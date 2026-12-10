import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Flex position="relative" zIndex={2} opacity={0.5}>
    <Text>content</Text>
  </Flex>
);
