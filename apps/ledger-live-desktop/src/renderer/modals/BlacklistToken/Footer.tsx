import type { TokenCurrencyId } from "@ledgerhq/types-live";
import React, { useCallback } from "react";
import Button from "~/renderer/components/Button";
import { Trans } from "react-i18next";
import Box from "~/renderer/components/Box";
import { useDispatch } from "LLD/hooks/redux";
import { blacklistToken } from "~/renderer/actions/settings";
import { TokenCurrency } from "@domain/entity-currency-token";

const Footer = ({ onClose, token }: { onClose?: () => void; token: TokenCurrency }) => {
  const dispatch = useDispatch();
  const confirmBlacklistToken = useCallback(
    (tokenId: TokenCurrencyId) => {
      dispatch(blacklistToken(tokenId));
    },
    [dispatch],
  );
  return (
    <Box horizontal alignItems="center" justifyContent="flex-end" flow={2}>
      <Button onClick={onClose}>
        <Trans i18nKey="common.cancel" />
      </Button>
      <Button
        data-testid="modal-confirm-button"
        onClick={() => {
          confirmBlacklistToken(token.id);
          onClose?.();
        }}
        primary
      >
        <Trans i18nKey="blacklistToken.hideCTA" />
      </Button>
    </Box>
  );
};
export default Footer;
