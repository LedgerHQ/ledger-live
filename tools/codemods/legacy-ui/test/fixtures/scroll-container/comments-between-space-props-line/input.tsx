import { Text } from "react-native";
import { ScrollContainer } from "@ledgerhq/native-ui";

export const Fixture = () => (
  <>
    <ScrollContainer
      mt={3} // top
      mb={2}
      testID="first"
    >
      <Text>content</Text>
    </ScrollContainer>
    <ScrollContainer
      mt={3} // top
      mb={2}
    >
      <Text>content</Text>
    </ScrollContainer>
  </>
);
