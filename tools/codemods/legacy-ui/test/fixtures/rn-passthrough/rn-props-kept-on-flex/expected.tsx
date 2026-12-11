import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Box
    testID="row"
    accessibilityLabel="row"
    aria-hidden={false}
    pointerEvents="box-none"
    onLayout={() => undefined}
    onTouchEnd={() => undefined}
    style={{ flexGrow: 1 }}
  >
    <Text>content</Text>
  </Box>
);
