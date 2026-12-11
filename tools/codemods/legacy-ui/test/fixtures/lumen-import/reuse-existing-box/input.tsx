import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Flex mt={3}>
    <Box lx={{ marginTop: "s4" }}>
      <Text>content</Text>
    </Box>
  </Flex>
);
