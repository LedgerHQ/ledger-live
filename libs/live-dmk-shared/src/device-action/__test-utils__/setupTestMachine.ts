import {
  GetDeviceStatusDeviceAction,
  type GetDeviceStatusDAInput,
  GetDeviceStatusDAOutput,
  GetDeviceMetadataDeviceAction,
  type GetDeviceMetadataDAInput,
  GetDeviceMetadataDAOutput,
  GoToDashboardDeviceAction,
  InstallOrUpdateAppsDeviceAction,
  InstallOrUpdateAppsDAIntermediateValue,
  InstallOrUpdateAppsDAOutput,
  OpenAppWithDependenciesDeviceAction,
  OpenAppWithDependenciesDAOutput,
  OpenAppWithDependenciesDAIntermediateValue,
  UnknownDAError,
  UserInteractionRequired,
} from "@ledgerhq/device-management-kit";
import { Left, Right } from "purify-ts";
import { assign, createMachine } from "xstate";

export const setupGoToDashboardMock = (error: boolean = false) => {
  (GoToDashboardDeviceAction as jest.Mock).mockImplementation(() => ({
    makeStateMachine: jest.fn().mockImplementation(() =>
      createMachine({
        id: "MockGoToDashboardDeviceAction",
        initial: "ready",
        states: {
          ready: {
            after: {
              0: "done",
            },
            entry: assign({
              intermediateValue: () => ({
                requiredUserInteraction: UserInteractionRequired.None,
              }),
            }),
          },
          done: {
            type: "final",
          },
        },
        output: () => {
          return error ? Left(new UnknownDAError("GoToDashboard failed")) : Right(undefined);
        },
      }),
    ),
  }));
};

export const setupGetDeviceStatusMock = (
  deviceStatus: GetDeviceStatusDAOutput,
  error = false,
  onInput?: (input: GetDeviceStatusDAInput) => void,
) => {
  (GetDeviceStatusDeviceAction as jest.Mock).mockImplementation(() => ({
    makeStateMachine: jest.fn().mockImplementation(() =>
      createMachine({
        id: "MockGetDeviceStatusDeviceAction",
        context: ({ input }) => {
          onInput?.(input as GetDeviceStatusDAInput);
          return {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
            },
          };
        },
        initial: "ready",
        states: {
          ready: {
            after: {
              0: "done",
            },
            entry: assign({
              intermediateValue: () => ({
                requiredUserInteraction: UserInteractionRequired.None,
              }),
            }),
          },
          done: {
            type: "final",
          },
        },
        output: () => {
          return error ? Left(new UnknownDAError("GetDeviceStatus failed")) : Right(deviceStatus);
        },
      }),
    ),
  }));
};

export const setupGetDeviceStatusSequenceMock = (deviceStatuses: GetDeviceStatusDAOutput[]) => {
  const statuses = [...deviceStatuses];

  (GetDeviceStatusDeviceAction as jest.Mock).mockImplementation(() => ({
    makeStateMachine: jest.fn().mockImplementation(() => {
      return createMachine({
        id: "MockGetDeviceStatusDeviceAction",
        initial: "ready",
        states: {
          ready: {
            after: {
              0: "done",
            },
            entry: assign({
              intermediateValue: () => ({
                requiredUserInteraction: UserInteractionRequired.None,
              }),
            }),
          },
          done: {
            type: "final",
          },
        },
        output: () => {
          const deviceStatus = statuses.shift() ?? deviceStatuses[deviceStatuses.length - 1];

          return Right(deviceStatus);
        },
      });
    }),
  }));
};

export const setupGetDeviceMetadataMock = (
  metadata: GetDeviceMetadataDAOutput,
  error = false,
  options?: {
    requiredUserInteraction?: UserInteractionRequired;
    onInput?: (input: GetDeviceMetadataDAInput) => void;
  },
) => {
  const requiredUserInteraction = options?.requiredUserInteraction ?? UserInteractionRequired.None;
  (GetDeviceMetadataDeviceAction as jest.Mock).mockImplementation(() => ({
    makeStateMachine: jest.fn().mockImplementation(() =>
      createMachine({
        id: "MockGetDeviceMetadataDeviceAction",
        context: ({ input }) => {
          options?.onInput?.(input as GetDeviceMetadataDAInput);
          return {
            intermediateValue: {
              requiredUserInteraction,
            },
          };
        },
        initial: "ready",
        states: {
          ready: {
            after: {
              0: "done",
            },
            entry: assign({
              intermediateValue: () => ({
                requiredUserInteraction,
              }),
            }),
          },
          done: {
            type: "final",
          },
        },
        output: () => {
          return error ? Left(new UnknownDAError("GetDeviceMetadata failed")) : Right(metadata);
        },
      }),
    ),
  }));
};

export const setupOpenAppWithDependenciesMock = (
  result: OpenAppWithDependenciesDAOutput,
  intermediateValue: OpenAppWithDependenciesDAIntermediateValue,
  error = false,
) => {
  (OpenAppWithDependenciesDeviceAction as jest.Mock).mockImplementation(() => ({
    makeStateMachine: jest.fn().mockImplementation(() =>
      createMachine({
        id: "MockOpenAppWithDependenciesDeviceAction",
        initial: "ready",
        states: {
          ready: {
            after: {
              0: "done",
            },
            entry: assign({
              intermediateValue: () => intermediateValue,
            }),
          },
          done: {
            type: "final",
          },
        },
        output: () => {
          return error ? Left(new UnknownDAError("OpenAppWithDependencies failed")) : Right(result);
        },
      }),
    ),
  }));
};

export const setupInstallOrUpdateAppsMock = (
  result: InstallOrUpdateAppsDAOutput,
  intermediateValue: InstallOrUpdateAppsDAIntermediateValue,
  error = false,
) => {
  (InstallOrUpdateAppsDeviceAction as jest.Mock).mockImplementation(() => ({
    makeStateMachine: jest.fn().mockImplementation(() =>
      createMachine({
        id: "MockInstallOrUpdateAppsDeviceAction",
        initial: "ready",
        states: {
          ready: {
            after: {
              0: "done",
            },
            entry: assign({
              intermediateValue: () => intermediateValue,
            }),
          },
          done: {
            type: "final",
          },
        },
        output: () => {
          return error ? Left(new UnknownDAError("InstallOrUpdateApps failed")) : Right(result);
        },
      }),
    ),
  }));
};
