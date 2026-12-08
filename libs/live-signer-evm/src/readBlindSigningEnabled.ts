import {
  ApduBuilder,
  CommandResultFactory,
  isSuccessCommandResult,
  type ApduResponse,
  type Command,
  type CommandResult,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";

const APP_CONFIGURATION_DATA_LENGTH = 4;
const ARBITRARY_DATA_ENABLED_FLAG = 0x01;
const COMMAND_TIMEOUT_MS = 3000;

const isSuccessStatusWord = ({ statusCode }: ApduResponse) =>
  statusCode.length === 2 && statusCode[0] === 0x90 && statusCode[1] === 0x00;

// The signer kit keeps its own GetAppConfiguration command internal.
const readBlindSigningCommand: Command<boolean | undefined> = {
  name: "readBlindSigningEnabled",
  getApdu: () => new ApduBuilder({ cla: 0xe0, ins: 0x06, p1: 0x00, p2: 0x00 }).build(),
  parseResponse: (response): CommandResult<boolean | undefined> => {
    const trusted =
      isSuccessStatusWord(response) && response.data.length >= APP_CONFIGURATION_DATA_LENGTH;
    return CommandResultFactory({
      data: trusted ? (response.data[0] & ARBITRARY_DATA_ENABLED_FLAG) !== 0 : undefined,
    });
  },
};

/** Undefined when the answer can't be trusted: the setting is not known to be off. */
export async function readBlindSigningEnabled(
  dmk: DeviceManagementKit,
  sessionId: string,
): Promise<boolean | undefined> {
  try {
    const result = await dmk.sendCommand({
      sessionId,
      command: readBlindSigningCommand,
      abortTimeout: COMMAND_TIMEOUT_MS,
    });
    return isSuccessCommandResult(result) ? result.data : undefined;
  } catch {
    return undefined;
  }
}
