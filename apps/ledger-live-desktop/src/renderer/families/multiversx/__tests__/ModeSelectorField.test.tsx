import React from "react";
import { render, screen } from "tests/testSetup";
import ModeSelectorField from "../components/Modals/Claim/fields/ModeSelectorField";

describe("MultiversX claim ModeSelectorField", () => {
  it.each([
    ["Compound Rewards", "compoundReward"],
    ["Claim Rewards", "claimReward"],
  ])("sets the generic %s mode", async (label, mode) => {
    const onChange = jest.fn();
    const { user } = render(<ModeSelectorField mode="claimReward" onChange={onChange} />);

    await user.click(screen.getByText(label));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(mode);
  });
});
