import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box lx={{ position: "relative", zIndex: 2, opacity: 0.5 }}>
    <Text>content</Text>
  </Box>
);
