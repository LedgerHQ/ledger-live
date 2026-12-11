import { Text } from "react-native";
import {
  Box, // layout wrapper
  Flex /* row layout */,
} from "@ledgerhq/native-ui";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Box>
    <Flex>
      <Animated.ScrollView style={{ marginTop: 4 }}>
        <Text>content</Text>
      </Animated.ScrollView>
    </Flex>
  </Box>
);
