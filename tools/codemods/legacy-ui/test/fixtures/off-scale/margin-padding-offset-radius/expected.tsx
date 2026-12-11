import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box>
    <Box lx={{ marginTop: "s8" }} style={{ marginBottom: 20, paddingTop: -3, top: 120 }} />
    <Box style={{ borderRadius: 4 }} />
    <Text>content</Text>
  </Box>
);
