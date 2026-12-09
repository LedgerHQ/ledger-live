import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box>
    <Box lx={{ borderRadius: "none" }} />
    <Box lx={{ borderRadius: "xs" }} />
    <Box lx={{ borderRadius: "sm" }} />
    <Text>content</Text>
  </Box>
);
