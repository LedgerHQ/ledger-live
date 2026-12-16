import React from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@ledgerhq/lumen-ui-react";
import { Close } from "@ledgerhq/lumen-ui-react/symbols";

type Props = {
  onRequestClose: (mouseEvent: React.MouseEvent<Element, MouseEvent>) => void;
};

export const CloseButton = ({ onRequestClose }: Props) => {
  const { t } = useTranslation();
  return (
    <IconButton
      appearance="transparent"
      size="xs"
      icon={Close}
      aria-label={t("common.close")}
      onClick={onRequestClose}
      data-testid="mad-close-button"
      className="absolute top-16 end-24 z-[1000]"
    />
  );
};
