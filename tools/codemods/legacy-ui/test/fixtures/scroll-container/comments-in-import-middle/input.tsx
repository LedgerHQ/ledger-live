import { Text } from "react-native";
import {
  Box, // layout wrapper
  ScrollContainer, // scroller
  Flex /* row layout */,
} from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Box>
    <Flex>
      <ScrollContainer mt={2}>
        <Text>content</Text>
      </ScrollContainer>
    </Flex>
  </Box>
);
