import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box lx={{ flexDirection: "row", flex: 1, overflow: "hidden" }}>
    <Text>content</Text>
  </Box>
);
