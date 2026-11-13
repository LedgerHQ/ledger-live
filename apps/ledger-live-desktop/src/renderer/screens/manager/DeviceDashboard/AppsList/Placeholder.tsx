import React from "react";
import { Trans } from "react-i18next";
import Text from "~/renderer/components/Text";
import NoResults from "~/renderer/icons/NoResults";
import Box from "~/renderer/components/Box/Box";

type Props = {
  /** A filter narrows the list, so the hint points at the filters instead of the spelling. */
  hasActiveFilters?: boolean;
};

const Placeholder = ({ hasActiveFilters }: Props) => {
  return (
    <Box py={6} flex={1} alignContent="center">
      <Box mb={4} horizontal color="neutral.c40" justifyContent="center">
        <NoResults />
      </Box>
      <Text textAlign="center" ff="Inter|SemiBold" fontSize={6}>
        <Trans i18nKey="manager.applist.noResultsFound" />
      </Text>
      <Text textAlign="center" fontSize={4}>
        <Trans
          i18nKey={
            hasActiveFilters ? "manager.applist.placeholder" : "manager.applist.noResultsDesc"
          }
        />
      </Text>
    </Box>
  );
};
export default Placeholder;
