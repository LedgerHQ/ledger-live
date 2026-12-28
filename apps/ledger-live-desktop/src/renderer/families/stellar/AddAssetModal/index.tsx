import { ActivationAccount } from "~/renderer/components/ActivationAccount";
import React, { PureComponent } from "react";
import Modal from "~/renderer/components/Modal";
import Body, { Data } from "./Body";
import { StepId } from "./types";

type State = {
  stepId: StepId;
};
const INITIAL_STATE: State = {
  stepId: "assets",
};
class OptInModal extends PureComponent<Data, State> {
  state: State = INITIAL_STATE;
  handleReset = () => this.setState({ ...INITIAL_STATE });

  handleStepChange = (stepId: StepId) =>
    this.setState({
      stepId,
    });

  render() {
    const { stepId } = this.state;

    const isModalLocked = ["connectDevice", "confirmation"].includes(stepId);
    return (
      <Modal
        name="MODAL_STELLAR_ADD_ASSET"
        centered
        onHide={this.handleReset}
        preventBackdropClick={isModalLocked}
        render={({ onClose, data }) => {
          const renderBody = (params: Data) => (
            <Body
              stepId={stepId}
              onClose={onClose}
              onChangeStepId={this.handleStepChange}
              params={params}
            />
          );
          if (data && "accountId" in data) {
            return (
              <ActivationAccount accountId={data.accountId} onClose={onClose}>
                {account => renderBody({ account })}
              </ActivationAccount>
            );
          }
          return data && renderBody(data);
        }}
      />
    );
  }
}
export default OptInModal;
