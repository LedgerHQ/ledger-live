import { step } from "tests/misc/reporters/step";
import { Modal } from "tests/component/modal.component";

type EnablePasswordOptions = {
  newPassword: string;
  confirmPassword: string;
};

export class PasswordlockModal extends Modal {
  private readonly switchButton = this.page.getByTestId("settings-password-lock-switch");
  private readonly newPasswordInput = this.page.getByTestId("new-password-input");
  private readonly confirmPasswordInput = this.page.getByTestId("confirm-password-input");
  readonly saveButton = this.page.getByTestId("modal-save-button");

  @step("Toggle password lock")
  async toggle() {
    await this.switchButton.click();
  }

  @step("Enter password")
  async enablePassword(options: EnablePasswordOptions) {
    const { newPassword, confirmPassword } = options;
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(confirmPassword);
    await this.saveButton.click();
  }
}
