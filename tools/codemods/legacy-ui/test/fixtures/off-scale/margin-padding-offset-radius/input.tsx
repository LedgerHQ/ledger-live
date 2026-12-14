import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Flex>
    <Flex mt={3} mb={20} pt={-3} top={14} />
    <Flex borderRadius={4} />
    <Text>content</Text>
  </Flex>
);
