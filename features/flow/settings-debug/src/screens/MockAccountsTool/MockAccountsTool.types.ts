import type { MockAccountsToolPort } from "../../ports";

export type MockAccountsToolProps = Readonly<{
  port: MockAccountsToolPort;
  onBack?: () => void;
  testID?: string;
}>;
