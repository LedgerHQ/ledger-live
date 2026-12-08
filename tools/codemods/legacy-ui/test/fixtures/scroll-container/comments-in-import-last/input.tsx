import { Text } from "react-native";
import {
  Box, // layout wrapper
  ScrollContainer, // scroller
} from "@ledgerhq/native-ui";

export const Fixture = () => (
  <Box>
    <ScrollContainer mt={2}>
      <Text>content</Text>
    </ScrollContainer>
  </Box>
);
