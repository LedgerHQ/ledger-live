import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

const isCentered = true;

export const Fixture = () => (
  <Box lx={{ alignItems: isCentered ? "center" : "flex-start" }}>
    <Text>content</Text>
  </Box>
);
