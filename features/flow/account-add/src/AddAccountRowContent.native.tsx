import React from "react";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import {
  Box,
  ListItemContent,
  ListItemContentRow,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  Tag,
} from "@ledgerhq/lumen-ui-rnative";
import type { AddAccountFoundRow, AddAccountNetworkIcon } from "./AddAccountView.types";

export const ADD_ACCOUNT_CARD = {
  backgroundColor: "surface",
  borderRadius: "md",
  paddingHorizontal: "s8",
  paddingVertical: "s4",
} as const;

type AddAccountSummaryProps = Readonly<{
  row: AddAccountFoundRow;
  networkIcon: AddAccountNetworkIcon;
}>;

export function AddAccountSummary({ row, networkIcon }: AddAccountSummaryProps) {
  return (
    <ListItemLeading>
      <ListItemContent>
        <ListItemContentRow>
          <ListItemTitle>{row.name}</ListItemTitle>
          {row.tag ? <Tag size="sm" appearance="gray" label={row.tag.toUpperCase()} /> : null}
        </ListItemContentRow>
        {row.address ? (
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
            <ListItemDescription>{row.address}</ListItemDescription>
            <CryptoIcon
              ledgerId={networkIcon.ledgerId}
              ticker={networkIcon.ticker}
              size={20}
              shape="circle"
            />
          </Box>
        ) : null}
      </ListItemContent>
    </ListItemLeading>
  );
}

export function AddAccountAmounts({ row }: Readonly<{ row: AddAccountFoundRow }>) {
  if (!row.amount) return null;
  return (
    <ListItemContent>
      {row.countervalue ? <ListItemTitle>{row.countervalue}</ListItemTitle> : null}
      <ListItemDescription>{row.amount}</ListItemDescription>
    </ListItemContent>
  );
}
