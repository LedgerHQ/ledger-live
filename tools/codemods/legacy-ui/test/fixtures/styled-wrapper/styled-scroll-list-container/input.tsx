import { Text } from "react-native";
import styled from "styled-components/native";
import { ScrollListContainer } from "@ledgerhq/native-ui";

const List = styled(ScrollListContainer)`
  flex: 1;
`;

export const Fixture = () => (
  <List>
    <Text>content</Text>
  </List>
);
