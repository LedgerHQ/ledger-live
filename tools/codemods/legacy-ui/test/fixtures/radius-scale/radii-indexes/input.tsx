import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Flex>
    <Flex borderRadius={0} />
    <Flex borderRadius={1} />
    <Flex borderRadius={2} />
    <Text>content</Text>
  </Flex>
);
