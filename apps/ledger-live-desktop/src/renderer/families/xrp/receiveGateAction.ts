import type { XrpFamily } from "./types";
import { openXrpDialog } from "./xrpDialog";

const receiveGateAction: NonNullable<XrpFamily["receiveGateAction"]> = ({
  accountId,
  token,
  dispatch,
}) => {
  dispatch(
    openXrpDialog(accountId, {
      screen: "addAsset",
      ...(token && { token }),
    }),
  );
};

export default receiveGateAction;
