import { describe, expect, it } from "vitest";

import { normalizeApiError } from "@/lib/api/errors";

describe("normalizeApiError", () => {
  it("normalizes unknown errors without leaking raw details", () => {
    expect(normalizeApiError(new Error("secret"))).toEqual({
      code: "UNKNOWN_ERROR",
      message: "Something went wrong.",
    });
  });

  it("maps network-shaped axios errors", () => {
    const error = {
      isAxiosError: true,
      code: "ECONNABORTED",
      toJSON: () => ({}),
    };

    expect(normalizeApiError(error).code).toBe("TIMEOUT");
  });
});
