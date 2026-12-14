import { Text } from "react-native";
import {
  Box, // layout wrapper
} from "@ledgerhq/native-ui";
import Animated from "react-native-reanimated";

export const Fixture = () => (
  <Box>
    <Animated.ScrollView style={{ marginTop: 4 }}>
      <Text>content</Text>
    </Animated.ScrollView>
  </Box>
);
