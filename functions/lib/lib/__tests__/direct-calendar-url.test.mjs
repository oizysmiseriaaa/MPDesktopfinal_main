import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { getDirectCalendarUrl } = require("../route-helpers.js");

describe("direct calendar feed URL", () => {
  it("targets the deployed API function and read-only iCal route", () => {
    const previousFunctionTarget = process.env.FUNCTION_TARGET;
    process.env.FUNCTION_TARGET = "api";
    const request = {
      get: (header) =>
        ({
          "x-forwarded-proto": "https",
          "x-forwarded-host": "asia-southeast1-unified-booker.cloudfunctions.net",
          host: "localhost",
        })[header],
      protocol: "http",
    };

    try {
      expect(getDirectCalendarUrl(request, "unit-123")).toBe(
        "https://asia-southeast1-unified-booker.cloudfunctions.net/api/ical/unit-123.ics",
      );
    } finally {
      if (previousFunctionTarget === undefined) {
        delete process.env.FUNCTION_TARGET;
      } else {
        process.env.FUNCTION_TARGET = previousFunctionTarget;
      }
    }
  });
});
