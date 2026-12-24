import React, { PureComponent } from "react";
import Modal from "~/renderer/components/Modal";
import Body from "./Body";
import { StepId } from "./types";
import type { DeregistrationKind } from "@ledgerhq/live-common/families/cardano/drep";
import { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";

type State = {
  stepId: StepId;
};
const INITIAL_STATE: { stepId: StepId } = {
  stepId: "summary",
};

export type UnDelegationModalProps = {
  account: CardanoAccount;
  /** What the user chose on the account page. Defaults to "undelegate". */
  kind?: DeregistrationKind;
};

class UndelegationModal extends PureComponent<UnDelegationModalProps, State> {
  state = INITIAL_STATE;
  handleReset = () =>
    this.setState({
      ...INITIAL_STATE,
    });

  handleStepChange = (stepId: StepId) =>
    this.setState({
      stepId,
    });

  render() {
    const { stepId } = this.state;
    const isModalLocked = ["connectDevice", "confirmation"].includes(stepId);
    return (
      <Modal
        centered
        name="MODAL_CARDANO_UNDELEGATE"
        onHide={this.handleReset}
        preventBackdropClick={isModalLocked}
        width={550}
        render={({ onClose, data }) => (
          <div data-testid="modal-cardano-undelegate">
            <Body
              stepId={stepId}
              name="MODAL_CARDANO_UNDELEGATE"
              onClose={onClose}
              onChangeStepId={this.handleStepChange}
              params={data || {}}
            />
          </div>
        )}
      />
    );
  }
}

export default UndelegationModal;
