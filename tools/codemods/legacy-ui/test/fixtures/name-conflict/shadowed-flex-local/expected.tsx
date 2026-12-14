import { Text } from "react-native";
import { Flex } from "@ledgerhq/native-ui";

export const Fixture = () => {
  const Inner = () => {
    const Flex = () => null;
    return <Flex />;
  };
  return (
    <Flex mt={3}>
      <Inner />
      <Text>content</Text>
    </Flex>
  );
};
