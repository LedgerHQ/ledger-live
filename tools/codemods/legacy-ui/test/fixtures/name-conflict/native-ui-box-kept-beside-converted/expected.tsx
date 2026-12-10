import { Text } from "react-native";
import { Box } from "@ledgerhq/native-ui";
import { Box as LumenBox } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <LumenBox lx={{ marginTop: "s8" }}>
    <Box bg="neutral.c30">
      <Text>content</Text>
    </Box>
  </LumenBox>
);
