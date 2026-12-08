import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Flex>
    <Flex mt={0} mr={1} mb={2} ml={3} />
    <Flex pt={4} pr={5} pb={6} />
    <Flex pl={7} m={8} />
    <Flex p={9} mx={10} />
    <Flex py={11} marginX={12} />
    <Flex paddingY={13} />
    <Text>content</Text>
  </Flex>
);
