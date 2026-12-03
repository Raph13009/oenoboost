import { describe, expect, it } from "vitest";
import {
  aopHasEditorialContent,
  isAopPubliclyAvailable,
  isPublishedStatus,
} from "./content-availability";

describe("content-availability", () => {
  it("treats only published non-deleted rows as published", () => {
    expect(isPublishedStatus({ status: "published", deleted_at: null })).toBe(true);
    expect(isPublishedStatus({ status: "draft", deleted_at: null })).toBe(false);
    expect(isPublishedStatus({ status: "archived", deleted_at: null })).toBe(false);
    expect(
      isPublishedStatus({ status: "published", deleted_at: "2026-01-01" }),
    ).toBe(false);
  });

  it("requires editorial signals for AOP availability", () => {
    expect(aopHasEditorialContent({ name: "X" } as never)).toBe(false);
    expect(aopHasEditorialContent({ history_fr: "  " })).toBe(false);
    expect(aopHasEditorialContent({ history_fr: "Histoire" })).toBe(true);
    expect(aopHasEditorialContent({ area_hectares: 12 })).toBe(true);
    expect(
      isAopPubliclyAvailable({
        status: "published",
        deleted_at: null,
        history_fr: "Histoire",
      }),
    ).toBe(true);
    expect(
      isAopPubliclyAvailable({
        status: "published",
        deleted_at: null,
      }),
    ).toBe(false);
  });
});
