import { defineApiServices } from "../../compose";
import { lwIconsApi, lwIconsApiExtra } from "./api";
import { lwIconsService } from "./service";

const common = { ledgerClientVersion: "test" };
const own = { lwIconsCdnUrl: "https://lw-icons.test/cdn" };

describe("lwIconsService", () => {
  it("registers the lw-icons api", () => {
    expect(lwIconsService(() => own).api).toBe(lwIconsApi);
  });

  it("builds the same extraArgument as lwIconsApiExtra", () => {
    expect(lwIconsService(() => own).buildExtra(common)).toEqual(lwIconsApiExtra(own));
  });

  it("does not read the config before the extraArgument is created", () => {
    const readConfig = jest.fn(() => own);
    const services = defineApiServices([lwIconsService(readConfig)]);

    expect(readConfig).not.toHaveBeenCalled();
    expect(services.createExtra(common)).toEqual(own);
    expect(readConfig).toHaveBeenCalledTimes(1);
  });

  it("fails at createExtra on an empty url", () => {
    const services = defineApiServices([lwIconsService(() => ({ lwIconsCdnUrl: "" }))]);

    expect(() => services.createExtra(common)).toThrow();
  });
});
