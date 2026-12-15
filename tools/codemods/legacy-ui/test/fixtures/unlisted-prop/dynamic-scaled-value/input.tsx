import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

const gap = 3;

export const Fixture = () => (
  <Flex mt={gap} borderRadius={gap}>
    <Text>content</Text>
  </Flex>
);
