import React from "react";
import {
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Switch,
} from "@ledgerhq/lumen-ui-react";

type DappToggleProps = { isDapp: boolean; onToggleDapp: () => void };

const DappToggle = ({ isDapp, onToggleDapp }: DappToggleProps) => (
  <ListItem>
    <ListItemLeading>
      <ListItemContent>
        <ListItemTitle>ETH Dapp</ListItemTitle>
        <ListItemDescription>Wallet-API app by default</ListItemDescription>
      </ListItemContent>
    </ListItemLeading>
    <ListItemTrailing>
      <Switch aria-label="ETH Dapp" selected={isDapp} onChange={onToggleDapp} />
    </ListItemTrailing>
  </ListItem>
);

export default DappToggle;
