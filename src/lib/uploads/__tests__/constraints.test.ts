import { describe, expect, it } from "vitest";

import { uploadConstraints, validateFiles } from "@/lib/uploads/constraints";

describe("validateFiles", () => {
  it("accepts valid csv uploads", () => {
    const file = new File(["email\nadmin@example.com"], "users.csv", {
      type: "text/csv",
    });

    expect(validateFiles([file], uploadConstraints.csv)).toEqual([]);
  });

  it("rejects unsupported file extensions", () => {
    const file = new File(["bad"], "users.exe", {
      type: "application/octet-stream",
    });

    expect(validateFiles([file], uploadConstraints.csv)).toHaveLength(2);
  });
});
