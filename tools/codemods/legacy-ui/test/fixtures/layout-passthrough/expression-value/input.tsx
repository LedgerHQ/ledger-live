import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

const isCentered = true;

export const Fixture = () => (
  <Flex alignItems={isCentered ? "center" : "flex-start"}>
    <Text>content</Text>
  </Flex>
);
