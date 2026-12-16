import { createContext, useContext } from "react";
import {
  type AddAccountFlowKind,
  LEGACY_ADD_ACCOUNT_FLOW,
} from "~/renderer/analytics/addAccountFlow";

const AddAccountFlowKindContext = createContext<AddAccountFlowKind>(LEGACY_ADD_ACCOUNT_FLOW);

export const AddAccountFlowKindProvider = AddAccountFlowKindContext.Provider;

export const useAddAccountFlowKind = (): AddAccountFlowKind =>
  useContext(AddAccountFlowKindContext);
