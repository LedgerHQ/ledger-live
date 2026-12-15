import { Text } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import type { FlexBoxProps } from "@ledgerhq/native-ui/components/Layout/Flex/index";

export const Fixture = (props: FlexBoxProps) => (
  <Box lx={{ marginTop: "s8" }}>
    <Text>{String(props.mt)}</Text>
  </Box>
);
