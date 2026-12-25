import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import { UserRefusedAddress, UserRefusedOnDevice } from "@ledgerhq/hw-transport/errors";
import Algorand from "../src/Algorand";

describe("Algorand", () => {
  const PATH = "44'/283'/0'/0/0";
  const SIGNATURE = "22".repeat(64);
  const PUBLIC_KEY = "00".repeat(32);

  test("init", async () => {
    const transport = await openTransportReplayer(RecordStore.fromString(""));
    const algo = new Algorand(transport);
    expect(algo).not.toBe(undefined);
  });

  test("returns the signature followed by the status word", async () => {
    const transport = await openTransportReplayer(
      RecordStore.fromString(`
        => 800801000680000000abcd
        <= ${SIGNATURE}9000
      `),
    );

    const algorand = new Algorand(transport);

    await expect(algorand.sign(PATH, "abcd")).resolves.toEqual({
      signature: Buffer.from(`${SIGNATURE}9000`, "hex"),
    });
  });

  test("returns the public key and the address of the path", async () => {
    const transport = await openTransportReplayer(
      RecordStore.fromString(`
        => 800300000480000000
        <= ${PUBLIC_KEY}9000
      `),
    );

    const algorand = new Algorand(transport);

    await expect(algorand.getAddress(PATH)).resolves.toEqual({
      publicKey: PUBLIC_KEY,
      address: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ",
    });
  });

  test("rejects with UserRefusedOnDevice when the user refuses to sign on the device", async () => {
    const transport = await openTransportReplayer(
      RecordStore.fromString(`
        => 800801000680000000abcd
        <= 6986
      `),
    );

    const algorand = new Algorand(transport);

    await expect(algorand.sign(PATH, "abcd")).rejects.toThrow(UserRefusedOnDevice);
  });

  test("rejects with UserRefusedAddress when the user refuses the address on the device", async () => {
    const transport = await openTransportReplayer(
      RecordStore.fromString(`
        => 800380000480000000
        <= 6986
      `),
    );

    const algorand = new Algorand(transport);

    await expect(algorand.getAddress(PATH, true)).rejects.toThrow(UserRefusedAddress);
  });
});
