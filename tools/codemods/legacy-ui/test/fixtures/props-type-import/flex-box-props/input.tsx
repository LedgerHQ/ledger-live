import { Text } from "react-native";
import { ScrollContainer } from "@ledgerhq/native-ui";
import type { FlexBoxProps } from "@ledgerhq/native-ui/components/Layout/Flex/index";

export type Props = FlexBoxProps;

export const Fixture = () => (
  <ScrollContainer mt={2}>
    <Text>content</Text>
  </ScrollContainer>
);
