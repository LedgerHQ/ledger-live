import { ZodError } from "zod";
import { defineApiServices } from "../../compose";
import { lwIconsApi, lwIconsApiExtra } from "./api";
import { lwIconsService } from "./service";

const common = { ledgerClientVersion: "test" };
const own = { lwIconsCdnUrl: "https://icons.test" };

describe("lwIconsService", () => {
  it("registers the lw-icons api", () => {
    expect(lwIconsService(() => own).api).toBe(lwIconsApi);
  });

  it("builds the same extraArgument as lwIconsApiExtra", () => {
    expect(lwIconsService(() => own).buildExtra(common)).toEqual(lwIconsApiExtra(own));
  });

  it("fails at createExtra when the url is empty", () => {
    const services = defineApiServices([lwIconsService(() => ({ lwIconsCdnUrl: "" }))]);

    expect(() => services.createExtra(common)).toThrow(ZodError);
  });
});
