import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box lx={{ position: "absolute" }} style={{ top: "50%", marginLeft: "10%" }}>
    <Text>content</Text>
  </Box>
);
