import type { MockAccountsToolPort } from "../../ports";

export type MockAccountsToolProps = Readonly<{
  port: MockAccountsToolPort;
  testID?: string;
}>;
