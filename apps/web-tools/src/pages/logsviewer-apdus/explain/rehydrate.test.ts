import { rehydrate } from "./rehydrate";

const values = new Map([
  ["[Address#7QK2MZ4H:REDACTED bytes=20]", "0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed"],
  ["[Acct#C4V9T1RA]", "7"],
  ["[AppName#ABCDEFGH:REDACTED chars=5]", "Alice"],
]);

describe("rehydrate", () => {
  it("should replace known placeholders with their local values", () => {
    expect(
      rehydrate(
        "E1 asked m/44'/60'/[Acct#C4V9T1RA]'/0 for [Address#7QK2MZ4H:REDACTED bytes=20] in [AppName#ABCDEFGH:REDACTED chars=5].",
        values,
      ),
    ).toBe("E1 asked m/44'/60'/7'/0 for 0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed in Alice.");
  });

  it("should keep unknown placeholders and blocked markers as they are", () => {
    const text = "[Idx#ZZZZZZZZ] and [BLOCKED:Contacts] and [Data#7QK2MZ4H:REDACTED bytes=3]";
    expect(rehydrate(text, values)).toBe(text);
  });
});
