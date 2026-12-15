import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";
import { Box as LumenView } from "@ledgerhq/lumen-ui-rnative";

export const Fixture = () => (
  <Flex mt={3}>
    <LumenView>
      <Text>content</Text>
    </LumenView>
  </Flex>
);
