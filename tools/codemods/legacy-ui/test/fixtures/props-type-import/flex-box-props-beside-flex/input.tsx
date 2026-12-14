import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";
import type { FlexBoxProps } from "@ledgerhq/native-ui/components/Layout/Flex/index";

export const Fixture = (props: FlexBoxProps) => (
  <Flex mt={3}>
    <Text>{String(props.mt)}</Text>
  </Flex>
);
