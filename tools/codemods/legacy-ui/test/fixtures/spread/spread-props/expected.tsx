import { Text } from "react-native";
import { ScrollContainer } from "@ledgerhq/native-ui";

const props = { testID: "screen" };

export const Fixture = () => (
  <ScrollContainer mt={3} {...props}>
    <Text>content</Text>
  </ScrollContainer>
);
