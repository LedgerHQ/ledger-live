import { Text } from "react-native";
import { Box, Flex } from "@ledgerhq/native-ui";

const LumenBox = Box;

export const Fixture = () => (
  <Flex mt={3}>
    <Box bg="neutral.c30">
      <Text>content</Text>
    </Box>
    <LumenBox />
  </Flex>
);
