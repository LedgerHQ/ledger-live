import { Text } from "react-native";
import { Box } from "@ledgerhq/native-ui";

const props = { testID: "box" };

export const Fixture = () => (
  <Box {...props} mt={2}>
    <Text>content</Text>
  </Box>
);
