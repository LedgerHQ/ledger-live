import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import Algorand from "../src/Algorand";

test("Algorand init", async () => {
  const transport = await openTransportReplayer(RecordStore.fromString(""));
  const algo = new Algorand(transport);
  expect(algo).not.toBe(undefined);
});

test("returns the refusal status word as a signature when the user refuses on the device (LIVE-35919)", async () => {
  const transport = await openTransportReplayer(
    RecordStore.fromString(`
      => 800801000680000000abcd
      <= 6986
    `),
  );

  await expect(new Algorand(transport).sign("44'/283'/0'/0/0", "abcd")).resolves.toEqual({
    signature: Buffer.from("6986", "hex"),
  });
});
