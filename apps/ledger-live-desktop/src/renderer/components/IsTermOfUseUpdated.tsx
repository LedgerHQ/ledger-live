import { useEffect } from "react";
import { useDispatch } from "LLD/hooks/redux";
import { openTermsOfUseUpdateDialog } from "LLD/features/TermsOfUseUpdate/termsOfUseUpdateDialog";
import { isAcceptedTerms } from "~/renderer/terms";

const IsTermOfUseUpdated = () => {
  const dispatch = useDispatch();
  const shouldOpenModal = !isAcceptedTerms();

  useEffect(() => {
    if (shouldOpenModal) {
      dispatch(openTermsOfUseUpdateDialog());
    }
  }, [shouldOpenModal, dispatch]);

  return null;
};

export default IsTermOfUseUpdated;
