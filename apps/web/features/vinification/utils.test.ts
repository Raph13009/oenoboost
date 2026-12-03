import { describe, expect, it } from "vitest";
import type { VinificationStep, VinificationType } from "./types";
import {
  buildVinificationPhases,
  formatStepCount,
  isVinificationAvailable,
} from "./utils";

function step(
  partial: Partial<VinificationStep> & Pick<VinificationStep, "id" | "step_order">,
): VinificationStep {
  return {
    vinification_type_id: "t1",
    icon_url: null,
    title_fr: "Titre",
    title_en: "Title",
    summary_fr: null,
    summary_en: null,
    detail_fr: null,
    detail_en: null,
    phase_key: null,
    phase_label_fr: null,
    phase_label_en: null,
    timeline_label_fr: null,
    timeline_label_en: null,
    timeline_context_fr: null,
    timeline_context_en: null,
    takeaway_fr: null,
    takeaway_en: null,
    created_at: "",
    updated_at: "",
    ...partial,
  };
}

describe("isVinificationAvailable", () => {
  it("is false when coming soon", () => {
    expect(
      isVinificationAvailable({ is_coming_soon: true } as VinificationType),
    ).toBe(false);
  });

  it("is true otherwise", () => {
    expect(
      isVinificationAvailable({ is_coming_soon: false } as VinificationType),
    ).toBe(true);
  });
});

describe("buildVinificationPhases", () => {
  it("groups consecutive steps by phase_key", () => {
    const phases = buildVinificationPhases(
      [
        step({
          id: "1",
          step_order: 1,
          phase_key: "recolte",
          phase_label_fr: "Récolte",
        }),
        step({
          id: "2",
          step_order: 2,
          phase_key: "recolte",
          phase_label_fr: "Récolte",
        }),
        step({
          id: "3",
          step_order: 3,
          phase_key: "transformation",
          phase_label_fr: "Transformation",
        }),
      ],
      "fr",
    );

    expect(phases).toEqual([
      { key: "recolte", label: "Récolte", stepIndexes: [0, 1] },
      { key: "transformation", label: "Transformation", stepIndexes: [2] },
    ]);
  });
});

describe("formatStepCount", () => {
  it("localizes counts", () => {
    expect(formatStepCount(1, "fr")).toBe("1 étape");
    expect(formatStepCount(8, "fr")).toBe("8 étapes");
    expect(formatStepCount(8, "en")).toBe("8 steps");
  });
});
