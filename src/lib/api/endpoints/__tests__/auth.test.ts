import { describe, expect, it } from "vitest";

import { loginInputSchema, loginResponseSchema } from "@/lib/api/endpoints/auth";

describe("auth schemas", () => {
  it("validates login input", () => {
    expect(
      loginInputSchema.safeParse({
        email: "admin@example.com",
        password: "password123",
      }).success,
    ).toBe(true);
  });

  it("normalizes accessToken to token", () => {
    expect(
      loginResponseSchema.parse({
        accessToken: "abc",
        user: { id: "1", email: "admin@example.com", role: "admin" },
      }).token,
    ).toBe("abc");
  });
});
